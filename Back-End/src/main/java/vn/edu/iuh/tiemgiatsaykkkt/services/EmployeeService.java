package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.EmployeeRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.AccountResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Employee;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Role;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.EmployeeRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.RoleRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.UserRepository;
import vn.edu.iuh.tiemgiatsaykkkt.enums.WorkStatus;

import java.util.List;

@Service
public class EmployeeService {
    private final EmployeeRepository employeeRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final AccountService accountService;

    public EmployeeService(EmployeeRepository employeeRepository, UserRepository userRepository,
                           RoleRepository roleRepository, AccountService accountService) {
        this.employeeRepository = employeeRepository; this.userRepository = userRepository;
        this.roleRepository = roleRepository; this.accountService = accountService;
    }

    @Transactional(readOnly = true)
    public List<AccountResponse> findAll(String keyword) {
        List<Employee> employees = keyword == null || keyword.isBlank() ? employeeRepository.findAll()
                : employeeRepository.findByNameContainingIgnoreCaseOrEmailContainingIgnoreCaseOrPhoneNumberContaining(keyword, keyword, keyword);
        return employees.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public AccountResponse findById(Long id) { return employeeRepository.findById(id).map(this::toResponse).orElse(null); }

    @Transactional
    public AccountResponse create(EmployeeRequest request) {
        validateNew(request);
        Employee employee = new Employee(); copy(request, employee);
        employee.setActive(request.getActive() == null || request.getActive());
        employee.setWorkStatus(request.getWorkStatus() == null ? WorkStatus.PROBATION : request.getWorkStatus());
        employee.setRole(role(request.getRoleId()));
        return toResponse(employeeRepository.save(employee));
    }

    @Transactional
    public AccountResponse update(Long id, EmployeeRequest request) {
        Employee employee = employeeRepository.findById(id).orElse(null); if (employee == null) return null;
        if (request.getEmail() != null && !request.getEmail().equalsIgnoreCase(employee.getEmail()) && userRepository.existsByEmailIgnoreCase(request.getEmail()))
            throw new IllegalArgumentException("Email đã được sử dụng");
        if (request.getPhoneNumber() != null) validatePhoneNumber(request.getPhoneNumber(), id);
        copy(request, employee);
        if (request.getActive() != null) employee.setActive(request.getActive());
        if (request.getWorkStatus() != null) employee.setWorkStatus(request.getWorkStatus());
        if (request.getRoleId() != null) employee.setRole(role(request.getRoleId()));
        return toResponse(employeeRepository.save(employee));
    }

    @Transactional
    public boolean deactivate(Long id) {
        Employee employee = employeeRepository.findById(id).orElse(null); if (employee == null) return false;
        employee.setActive(false); employee.setWorkStatus(WorkStatus.INACTIVE); employeeRepository.save(employee); return true;
    }

    private void validateNew(EmployeeRequest request) {
        if (request.getEmail() == null || request.getEmail().isBlank() || request.getPassword() == null || request.getPassword().isBlank() || request.getName() == null || request.getName().isBlank())
            throw new IllegalArgumentException("Email, mật khẩu và họ tên là bắt buộc");
        if (userRepository.existsByEmailIgnoreCase(request.getEmail().trim())) throw new IllegalArgumentException("Email đã được sử dụng");
        validatePhoneNumber(request.getPhoneNumber(), null);
    }

    private Role role(Long roleId) {
        if (roleId == null) return null;
        return roleRepository.findById(roleId).orElseThrow(() -> new IllegalArgumentException("Không tìm thấy vai trò id = " + roleId));
    }

    private void copy(EmployeeRequest request, Employee employee) {
        if (request.getEmail() != null) employee.setEmail(request.getEmail().trim());
        if (request.getPassword() != null && !request.getPassword().isBlank()) employee.setPassword(request.getPassword());
        if (request.getName() != null) employee.setName(request.getName().trim());
        if (request.getPhoneNumber() != null) employee.setPhoneNumber(request.getPhoneNumber().trim());
        if (request.getDateOfBirth() != null) employee.setDateOfBirth(request.getDateOfBirth());
        if (request.getJoinDate() != null) employee.setJoinDate(request.getJoinDate());
        if (request.getAddress() != null) employee.setAddress(request.getAddress());
        if (request.getShift() != null) employee.setShift(request.getShift());
    }

    private AccountResponse toResponse(Employee employee) {
        AccountResponse response = accountService.toResponse(employee);
        response.setAccountType("EMPLOYEE"); response.setJoinDate(employee.getJoinDate()); response.setAddress(employee.getAddress());
        response.setWorkStatus(employee.getWorkStatus()); response.setShift(employee.getShift());
        if (employee.getRole() != null) { response.setRoleId(employee.getRole().getId()); response.setRoleName(employee.getRole().getName()); }
        return response;
    }

    private void validatePhoneNumber(String phoneNumber, Long currentUserId) {
        if (phoneNumber == null || phoneNumber.isBlank())
            throw new IllegalArgumentException("Số điện thoại là bắt buộc");
        String normalized = phoneNumber.trim();
        boolean alreadyUsed = currentUserId == null
                ? userRepository.existsByPhoneNumber(normalized)
                : userRepository.existsByPhoneNumberAndIdNot(normalized, currentUserId);
        if (alreadyUsed) throw new IllegalArgumentException("Số điện thoại đã được sử dụng");
    }
}
