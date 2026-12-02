package vn.edu.iuh.tiemgiatsaykkkt.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.EmployeeRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.AccountResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Employee;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Role;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.EmployeeRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.RoleRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.UserRepository;
import vn.edu.iuh.tiemgiatsaykkkt.enums.DeliveryStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.WorkStatus;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.DeliveryAssignmentRepository;
import vn.edu.iuh.tiemgiatsaykkkt.security.CurrentUser;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class EmployeeService {
    private final EmployeeRepository employeeRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final DeliveryAssignmentRepository deliveryAssignmentRepository;
    private final AccountService accountService;
    private final CurrentUser currentUser;

    @Transactional(readOnly = true)
    public List<AccountResponse> findAll(String keyword) {
        List<Employee> employees = keyword == null || keyword.isBlank() ? employeeRepository.findAll()
                : employeeRepository.findByNameContainingIgnoreCaseOrEmailContainingIgnoreCaseOrPhoneNumberContaining(
                        keyword, keyword, keyword);
        return employees.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public AccountResponse findById(Long id) {
        return employeeRepository.findById(id).map(this::toResponse).orElse(null);
    }

    @Transactional
    public AccountResponse create(EmployeeRequest request) {
        validateNew(request);
        Employee employee = new Employee();
        copy(request, employee);
        employee.setWorkStatus(request.getWorkStatus() == null ? WorkStatus.PROBATION : request.getWorkStatus());
        employee.setActive(employee.getWorkStatus() != WorkStatus.INACTIVE); // đã nghỉ thì khoá đăng nhập
        employee.setRole(role(request.getRoleId()));
        return toResponse(employeeRepository.save(employee));
    }

    @Transactional
    public AccountResponse update(Long id, EmployeeRequest request) {
        Employee employee = employeeRepository.findById(id).orElse(null);
        if (employee == null)
            return null;
        // Kiểm email, SĐT, mật khẩu mới (nếu có gửi)
        if (request.getEmail() != null) {
            String email = AccountService.normalizeEmail(request.getEmail());
            if (userRepository.existsByEmailIgnoreCaseAndIdNot(email, id))
                throw new IllegalArgumentException("Email đã được sử dụng");
        }
        if (request.getPhoneNumber() != null)
            validatePhoneNumber(request.getPhoneNumber(), id);
        if (request.getPassword() != null && !request.getPassword().isEmpty())
            AccountService.checkPassword(request.getPassword());
        if (request.getName() != null && request.getName().isBlank())
            throw new IllegalArgumentException("Họ tên không được để trống");
        validateDates(request);

        // Tính trước trạng thái active và vai trò sau khi cập nhật để kiểm tra chặn tự khoá / khoá ADMIN cuối cùng
        boolean targetActive = Boolean.TRUE.equals(employee.getActive());
        WorkStatus targetStatus = employee.getWorkStatus();
        if (request.getWorkStatus() != null) {
            targetStatus = request.getWorkStatus();
            targetActive = targetStatus != WorkStatus.INACTIVE;
        } else if (request.getActive() != null) {
            targetActive = request.getActive();
            if (!targetActive) targetStatus = WorkStatus.INACTIVE;
            else if (targetStatus == WorkStatus.INACTIVE) targetStatus = WorkStatus.ACTIVE;
        }
        Role targetRole = request.getRoleId() != null ? role(request.getRoleId()) : employee.getRole();
        checkAdminProtection(employee, targetActive, targetRole);
        checkShipperOpenTasks(employee, targetActive, targetRole);

        copy(request, employee);
        employee.setWorkStatus(targetStatus);
        employee.setActive(targetActive);
        if (request.getRoleId() != null)
            employee.setRole(targetRole);
        return toResponse(employeeRepository.save(employee));
    }

    @Transactional
    public boolean deactivate(Long id) {
        Employee employee = employeeRepository.findById(id).orElse(null);
        if (employee == null)
            return false;
        checkAdminProtection(employee, false, employee.getRole());
        checkShipperOpenTasks(employee, false, employee.getRole());
        employee.setActive(false);
        employee.setWorkStatus(WorkStatus.INACTIVE);
        employeeRepository.save(employee);
        return true;
    }

    private void checkAdminProtection(Employee employee, boolean targetActive, Role targetRole) {
        boolean isSelf = currentUser != null && employee.getId() != null && employee.getId().equals(currentUser.id());
        boolean wasActiveAdmin = Boolean.TRUE.equals(employee.getActive())
                && employee.getRole() != null && "ADMIN".equals(employee.getRole().getName());
        boolean willBeAdmin = targetRole != null && "ADMIN".equals(targetRole.getName());

        if (isSelf && !targetActive) {
            throw new IllegalArgumentException("Không thể tự cho nghỉ hoặc khoá tài khoản của chính mình");
        }
        if (isSelf && wasActiveAdmin && !willBeAdmin) {
            throw new IllegalArgumentException("Không thể tự hạ quyền quản trị của chính mình");
        }
        if (wasActiveAdmin && (!targetActive || !willBeAdmin)
                && employeeRepository.countByActiveTrueAndRole_Name("ADMIN") <= 1) {
            throw new IllegalArgumentException("Không thể khoá hoặc hạ quyền quản trị viên hoạt động cuối cùng");
        }
    }

    // T14: Chặn khoá hoặc đổi vai trò shipper khi còn lượt ASSIGNED/DELIVERING chưa làm
    private void checkShipperOpenTasks(Employee employee, boolean targetActive, Role targetRole) {
        boolean wasShipper = employee.getRole() != null && "SHIPPER".equals(employee.getRole().getName());
        boolean willBeShipper = targetRole != null && "SHIPPER".equals(targetRole.getName());
        if (!wasShipper || (targetActive && willBeShipper)) {
            return;
        }
        long open = deliveryAssignmentRepository.countByDeliveryStaffIdAndDeliveryStatusIn(
                employee.getId(), List.of(DeliveryStatus.ASSIGNED, DeliveryStatus.DELIVERING));
        if (open > 0) {
            throw new IllegalArgumentException("Shipper còn " + open + " lượt chưa làm, phân lại trước");
        }
    }

    // Thêm mới: bắt buộc họ tên, email đúng dạng, mật khẩu >= 6, SĐT VN, vai trò
    private void validateNew(EmployeeRequest request) {
        if (request.getName() == null || request.getName().isBlank())
            throw new IllegalArgumentException("Họ tên không được để trống");
        if (userRepository.existsByEmailIgnoreCase(AccountService.normalizeEmail(request.getEmail())))
            throw new IllegalArgumentException("Email đã được sử dụng");
        AccountService.checkPassword(request.getPassword());
        validatePhoneNumber(request.getPhoneNumber(), null);
        if (request.getRoleId() == null)
            throw new IllegalArgumentException("Vui lòng chọn vai trò cho nhân viên");
        validateDates(request);
    }

    private void validateDates(EmployeeRequest request) {
        AccountService.validateDateOfBirth(request.getDateOfBirth());
        if (request.getJoinDate() != null && request.getJoinDate().isAfter(LocalDate.now())) {
            throw new IllegalArgumentException("Ngày vào làm không được ở tương lai");
        }
    }

    private Role role(Long roleId) {
        if (roleId == null)
            return null;
        return roleRepository.findById(roleId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy vai trò id = " + roleId));
    }

    private void copy(EmployeeRequest request, Employee employee) {
        if (request.getEmail() != null)
            employee.setEmail(AccountService.normalizeEmail(request.getEmail()));
        if (request.getPassword() != null && !request.getPassword().isEmpty())
            employee.setPassword(request.getPassword());
        if (request.getName() != null)
            employee.setName(request.getName().trim());
        if (request.getPhoneNumber() != null)
            employee.setPhoneNumber(AccountService.normalizePhone(request.getPhoneNumber()));
        if (request.getDateOfBirth() != null)
            employee.setDateOfBirth(request.getDateOfBirth());
        if (request.getJoinDate() != null)
            employee.setJoinDate(request.getJoinDate());
        if (request.getAddress() != null)
            employee.setAddress(request.getAddress());
        if (request.getShift() != null)
            employee.setShift(request.getShift());
    }

    private AccountResponse toResponse(Employee employee) {
        AccountResponse response = accountService.toResponse(employee);
        response.setAccountType("EMPLOYEE");
        response.setJoinDate(employee.getJoinDate());
        response.setAddress(employee.getAddress());
        response.setWorkStatus(employee.getWorkStatus());
        response.setShift(employee.getShift());
        if (employee.getRole() != null) {
            response.setRoleId(employee.getRole().getId());
            response.setRoleName(employee.getRole().getName());
        }
        return response;
    }

    private void validatePhoneNumber(String phoneNumber, Long currentUserId) {
        if (phoneNumber == null || phoneNumber.isBlank())
            throw new IllegalArgumentException("Số điện thoại là bắt buộc");
        String normalized = AccountService.normalizePhone(phoneNumber); // bỏ khoảng trắng/dấu chấm, kiểm 10 số
        boolean alreadyUsed = currentUserId == null
                ? userRepository.existsByPhoneNumber(normalized)
                : userRepository.existsByPhoneNumberAndIdNot(normalized, currentUserId);
        if (alreadyUsed)
            throw new IllegalArgumentException("Số điện thoại đã được sử dụng");
    }
}
