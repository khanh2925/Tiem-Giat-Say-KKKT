package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.EmployeeRequest;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Employee;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Role;
import vn.edu.iuh.tiemgiatsaykkkt.enums.DeliveryStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.WorkStatus;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.DeliveryAssignmentRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.EmployeeRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.RoleRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.UserRepository;
import vn.edu.iuh.tiemgiatsaykkkt.security.CurrentUser;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EmployeeServiceTest {
    @Mock private EmployeeRepository employeeRepository;
    @Mock private UserRepository userRepository;
    @Mock private RoleRepository roleRepository;
    @Mock private DeliveryAssignmentRepository deliveryAssignmentRepository;
    @Mock private AccountService accountService;
    @Mock private CurrentUser currentUser;
    @InjectMocks private EmployeeService employeeService;

    @Test
    void createRejectsWhitespaceOnlyPassword() {
        EmployeeRequest req = new EmployeeRequest();
        req.setName("Nhân viên A");
        req.setEmail("nva@kkkt.vn");
        req.setPhoneNumber("0909123456");
        req.setPassword("      ");
        req.setRoleId(2L);

        assertThrows(IllegalArgumentException.class, () -> employeeService.create(req));
    }

    @Test
    void deactivateRejectsSelfDeactivation() {
        Employee admin = activeAdmin(5L);
        when(employeeRepository.findById(5L)).thenReturn(Optional.of(admin));
        when(currentUser.id()).thenReturn(5L);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> employeeService.deactivate(5L));
        assertEquals("Không thể tự cho nghỉ hoặc khoá tài khoản của chính mình", ex.getMessage());
    }

    @Test
    void updateRejectsSelfDemotion() {
        Employee admin = activeAdmin(5L);
        Role staffRole = new Role();
        staffRole.setId(2L);
        staffRole.setName("STAFF");

        when(employeeRepository.findById(5L)).thenReturn(Optional.of(admin));
        when(roleRepository.findById(2L)).thenReturn(Optional.of(staffRole));
        when(currentUser.id()).thenReturn(5L);

        EmployeeRequest req = new EmployeeRequest();
        req.setRoleId(2L);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> employeeService.update(5L, req));
        assertEquals("Không thể tự hạ quyền quản trị của chính mình", ex.getMessage());
    }

    @Test
    void deactivateRejectsLastActiveAdmin() {
        Employee otherAdmin = activeAdmin(5L);
        when(employeeRepository.findById(5L)).thenReturn(Optional.of(otherAdmin));
        when(currentUser.id()).thenReturn(99L);
        when(employeeRepository.countByActiveTrueAndRole_Name("ADMIN")).thenReturn(1L);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> employeeService.deactivate(5L));
        assertEquals("Không thể khoá hoặc hạ quyền quản trị viên hoạt động cuối cùng", ex.getMessage());
    }

    @Test
    void t14_deactivateRejectsShipperWithOpenTasks() {
        Role shipperRole = new Role();
        shipperRole.setId(3L);
        shipperRole.setName("SHIPPER");
        Employee shipper = new Employee();
        shipper.setId(4L);
        shipper.setActive(true);
        shipper.setWorkStatus(WorkStatus.ACTIVE);
        shipper.setRole(shipperRole);

        when(employeeRepository.findById(4L)).thenReturn(Optional.of(shipper));
        when(currentUser.id()).thenReturn(99L);
        when(deliveryAssignmentRepository.countByDeliveryStaffIdAndDeliveryStatusIn(
                4L, java.util.List.of(DeliveryStatus.ASSIGNED, DeliveryStatus.DELIVERING))).thenReturn(2L);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> employeeService.deactivate(4L));
        assertEquals("Shipper còn 2 lượt chưa làm, phân lại trước", ex.getMessage());
    }

    private Employee activeAdmin(Long id) {
        Role adminRole = new Role();
        adminRole.setId(1L);
        adminRole.setName("ADMIN");
        Employee e = new Employee();
        e.setId(id);
        e.setActive(true);
        e.setWorkStatus(WorkStatus.ACTIVE);
        e.setRole(adminRole);
        return e;
    }
}
