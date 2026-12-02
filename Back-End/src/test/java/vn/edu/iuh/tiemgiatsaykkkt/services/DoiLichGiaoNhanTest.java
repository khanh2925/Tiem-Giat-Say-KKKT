package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.CreateAssignmentRequest;
import vn.edu.iuh.tiemgiatsaykkkt.entities.*;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.WorkStatus;
import vn.edu.iuh.tiemgiatsaykkkt.orderlog.OrderLogService;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.*;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

// Phân công khác lịch khách hẹn: được đổi nhưng phải xác nhận với khách; buổi đã qua trong hôm nay thì chặn
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class DoiLichGiaoNhanTest {
    @Mock DeliveryAssignmentRepository deliveryAssignmentRepository;
    @Mock DeliveryImageRepository deliveryImageRepository;
    @Mock OrderRepository orderRepository;
    @Mock EmployeeRepository employeeRepository;
    @Mock DeliverySessionRepository deliverySessionRepository;
    @Mock DeliveryAreaRepository deliveryAreaRepository;
    @Mock PaymentRepository paymentRepository;
    @Mock PaymentMethodRepository paymentMethodRepository;
    @Mock OrderDetailRepository orderDetailRepository;
    @Mock OrderLogService orderLog;
    @InjectMocks DeliveryAssignmentService service;

    private final LocalDate mai = LocalDate.now().plusDays(1);
    private DeliverySession sang, chieu;
    private Order don;

    private DeliverySession buoi(long id, String ten, int tu, int den) {
        DeliverySession s = new DeliverySession();
        s.setId(id); s.setName(ten); s.setStartTime(LocalTime.of(tu, 0)); s.setEndTime(LocalTime.of(den, 0)); s.setIsActive(true);
        when(deliverySessionRepository.findById(id)).thenReturn(Optional.of(s));
        return s;
    }

    @BeforeEach
    void duLieu() {
        sang = buoi(1, "Sáng", 8, 11);
        chieu = buoi(2, "Chiều", 14, 17);
        buoi(9, "Khuya", 0, 1);   // buổi đã kết thúc trong hôm nay (trừ khi chạy test lúc nửa đêm)

        // Đơn hẹn shipper tới lấy Chiều ngày mai
        don = new Order();
        don.setId(77L); don.setStatus(OrderStatus.PENDING); don.setIsPickup(true);
        don.setPickupDate(mai); don.setPickupSession(chieu);
        when(orderRepository.findByIdForUpdate(77L)).thenReturn(Optional.of(don));

        Role role = new Role(); role.setName("SHIPPER");
        Employee ship = new Employee(); ship.setId(4L); ship.setName("Phạm Giao Hàng"); ship.setRole(role);
        ship.setActive(true); ship.setWorkStatus(WorkStatus.ACTIVE);
        when(employeeRepository.findById(4L)).thenReturn(Optional.of(ship));
        when(deliveryAssignmentRepository.save(any())).thenAnswer(i -> i.getArgument(0));
    }

    private CreateAssignmentRequest phan(long sessionId, LocalDate ngay, Boolean daXacNhan) {
        CreateAssignmentRequest r = new CreateAssignmentRequest();
        r.setOrderId(77L); r.setAssignmentType("PICKUP"); r.setDeliveryStaffId(4L);
        r.setDeliverySessionId(sessionId); r.setExpectedDeliveryDate(ngay); r.setConfirmedWithCustomer(daXacNhan);
        return r;
    }

    @Test
    void dungLichKhachKhongCanXacNhan() {
        assertNotNull(service.createAssignment(phan(2, mai, null)));
        assertEquals(chieu, don.getPickupSession());
    }

    @Test
    void khacLichMaChuaXacNhanThiBaoLoi() {
        Exception e = assertThrows(IllegalArgumentException.class, () -> service.createAssignment(phan(1, mai, null)));
        assertTrue(e.getMessage().contains("xác nhận với khách"));
        assertEquals(chieu, don.getPickupSession());   // lịch hẹn của đơn giữ nguyên
    }

    @Test
    void doiSomHonCoXacNhanThiCapNhatLichDon() {
        service.createAssignment(phan(1, mai, true));
        assertEquals(sang, don.getPickupSession());
        assertEquals(mai, don.getPickupDate());
    }

    @Test
    void buoiDaQuaTrongHomNayThiChan() {
        don.setPickupDate(LocalDate.now()); don.setPickupSession(null);   // khách chưa hẹn giờ, chỉ kiểm buổi đã qua
        Exception e = assertThrows(IllegalArgumentException.class, () -> service.createAssignment(phan(9, LocalDate.now(), true)));
        assertTrue(e.getMessage().contains("đã qua"));
    }
}
