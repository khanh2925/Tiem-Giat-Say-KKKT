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
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.PickupConfirmRequest;
import vn.edu.iuh.tiemgiatsaykkkt.entities.*;
import vn.edu.iuh.tiemgiatsaykkkt.enums.DeliveryStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.WorkStatus;
import vn.edu.iuh.tiemgiatsaykkkt.orderlog.OrderLogService;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.*;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class DeliveryAssignmentServiceTest {

    @Mock DeliveryAssignmentRepository deliveryAssignmentRepository;
    @Mock DeliveryImageRepository deliveryImageRepository;
    @Mock OrderRepository orderRepository;
    @Mock EmployeeRepository employeeRepository;
    @Mock DeliverySessionRepository deliverySessionRepository;
    @Mock DeliveryAreaRepository deliveryAreaRepository;
    @Mock PaymentRepository paymentRepository;
    @Mock PaymentMethodRepository paymentMethodRepository;
    @Mock PayOSService payOSService;
    @Mock OrderDetailRepository orderDetailRepository;
    @Mock OrderLogService orderLog;

    @InjectMocks DeliveryAssignmentService service;

    private final LocalDate tomorrow = LocalDate.now().plusDays(1);
    private Order order;
    private DeliverySession session;
    private Employee shipper;

    @BeforeEach
    void setUp() {
        session = new DeliverySession();
        session.setId(1L);
        session.setName("Sáng");
        session.setStartTime(LocalTime.of(8, 0));
        session.setEndTime(LocalTime.of(11, 0));
        session.setIsActive(true);
        when(deliverySessionRepository.findById(1L)).thenReturn(Optional.of(session));

        Role role = new Role();
        role.setName("SHIPPER");
        shipper = new Employee();
        shipper.setId(4L);
        shipper.setName("Phạm Giao Hàng");
        shipper.setRole(role);
        shipper.setActive(true);
        shipper.setWorkStatus(WorkStatus.ACTIVE);
        when(employeeRepository.findById(4L)).thenReturn(Optional.of(shipper));

        order = new Order();
        order.setId(100L);
        order.setStatus(OrderStatus.PENDING);
        order.setIsPickup(true);
        order.setPickupDate(tomorrow);
        order.setPickupSession(session);
        when(orderRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(order));
        when(deliveryAssignmentRepository.save(any())).thenAnswer(i -> i.getArgument(0));
    }

    @Test
    void createAssignmentLocksOrderForUpdate() {
        DeliveryArea orderArea = new DeliveryArea();
        orderArea.setId(7L);
        orderArea.setName("Phường 5");
        order.setDeliveryArea(orderArea);

        CreateAssignmentRequest req = new CreateAssignmentRequest();
        req.setOrderId(100L);
        req.setAssignmentType("PICKUP");
        req.setDeliveryStaffId(4L);
        req.setDeliverySessionId(1L);
        req.setExpectedDeliveryDate(tomorrow);

        var res = service.createAssignment(req);
        assertNotNull(res);
        assertEquals(7L, res.getDeliveryAreaId());
        verify(orderRepository).findByIdForUpdate(100L);
        verify(orderRepository, never()).findById(100L);
        verifyNoInteractions(deliveryAreaRepository);
    }

    @Test
    void confirmPickupClosesOtherOpenPickupAssignments() {
        DeliveryAssignment a = new DeliveryAssignment();
        a.setId(10L);
        a.setOrder(order);
        a.setAssignmentType("PICKUP");
        a.setDeliveryStatus(DeliveryStatus.DELIVERING);
        a.setDeliveryStaff(shipper);
        when(deliveryAssignmentRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(a));

        PickupConfirmRequest req = new PickupConfirmRequest();
        req.setBagCount(2);
        service.confirmPickup(10L, 4L, req);

        assertEquals(DeliveryStatus.DELIVERED, a.getDeliveryStatus());
        verify(deliveryAssignmentRepository).closeOpen(100L, "PICKUP");
    }

    @Test
    void cancelAssignmentDeletesAssignedAndLogs() {
        DeliveryAssignment a = new DeliveryAssignment();
        a.setId(11L);
        a.setOrder(order);
        a.setAssignmentType("PICKUP");
        a.setDeliveryStatus(DeliveryStatus.ASSIGNED);
        a.setDeliveryStaff(shipper);
        when(deliveryAssignmentRepository.findByIdForUpdate(11L)).thenReturn(Optional.of(a));

        service.cancelAssignment(11L);

        verify(deliveryAssignmentRepository).delete(a);
        verify(orderLog).log(eq(100L), eq("UNASSIGN"), contains("Hủy phân công"), any());
    }

    @Test
    void cancelAssignmentRejectsNonAssigned() {
        DeliveryAssignment a = new DeliveryAssignment();
        a.setId(12L);
        a.setOrder(order);
        a.setAssignmentType("PICKUP");
        a.setDeliveryStatus(DeliveryStatus.DELIVERING);
        when(deliveryAssignmentRepository.findByIdForUpdate(12L)).thenReturn(Optional.of(a));

        assertThrows(IllegalArgumentException.class, () -> service.cancelAssignment(12L));
        verify(deliveryAssignmentRepository, never()).delete(any());
    }

    @Test
    void createAssignmentRejectsDateBeyondFourDaysAndPickupAfterReturnDate() {
        CreateAssignmentRequest farFuture = new CreateAssignmentRequest();
        farFuture.setOrderId(100L);
        farFuture.setAssignmentType("PICKUP");
        farFuture.setDeliveryStaffId(4L);
        farFuture.setDeliverySessionId(1L);
        farFuture.setExpectedDeliveryDate(LocalDate.now().plusDays(4));
        farFuture.setConfirmedWithCustomer(true);

        IllegalArgumentException ex1 = assertThrows(IllegalArgumentException.class, () -> service.createAssignment(farFuture));
        assertTrue(ex1.getMessage().contains("4 ngày"));

        order.setReturnDate(LocalDate.now().plusDays(1));
        CreateAssignmentRequest afterReturn = new CreateAssignmentRequest();
        afterReturn.setOrderId(100L);
        afterReturn.setAssignmentType("PICKUP");
        afterReturn.setDeliveryStaffId(4L);
        afterReturn.setDeliverySessionId(1L);
        afterReturn.setExpectedDeliveryDate(LocalDate.now().plusDays(2));
        afterReturn.setConfirmedWithCustomer(true);

        IllegalArgumentException ex2 = assertThrows(IllegalArgumentException.class, () -> service.createAssignment(afterReturn));
        assertTrue(ex2.getMessage().contains("ngày hẹn giao"));
    }

    @Test
    void startTripRejectsFutureExpectedDate() {
        DeliveryAssignment a = new DeliveryAssignment();
        a.setId(13L);
        a.setOrder(order);
        a.setAssignmentType("PICKUP");
        a.setDeliveryStatus(DeliveryStatus.ASSIGNED);
        a.setDeliveryStaff(shipper);
        a.setExpectedDeliveryDate(LocalDate.now().plusDays(1));
        when(deliveryAssignmentRepository.findByIdForUpdate(13L)).thenReturn(Optional.of(a));

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> service.startTrip(13L, 4L));
        assertTrue(ex.getMessage().contains("Chưa đến ngày hẹn"));
        assertEquals(DeliveryStatus.ASSIGNED, a.getDeliveryStatus());
    }

    @Test
    void secondFailedReturnDropsDeliveryLegFeeWhenUnpaid() {
        order.setStatus(OrderStatus.DELIVERING);
        order.setIsPickup(true);
        order.setIsDelivery(true);
        order.setShippingFee(30_000.0);
        order.setTotalPrice(60_000.0);

        DeliveryAssignment a = new DeliveryAssignment();
        a.setId(14L);
        a.setOrder(order);
        a.setAssignmentType("RETURN");
        a.setDeliveryStatus(DeliveryStatus.DELIVERING);
        a.setDeliveryStaff(shipper);
        when(deliveryAssignmentRepository.findByIdForUpdate(14L)).thenReturn(Optional.of(a));
        when(deliveryAssignmentRepository.countByOrderIdAndAssignmentTypeAndDeliveryStatus(100L, "RETURN", DeliveryStatus.FAILED))
                .thenReturn(1L);

        vn.edu.iuh.tiemgiatsaykkkt.dtos.request.DeliveryFailRequest failReq = new vn.edu.iuh.tiemgiatsaykkkt.dtos.request.DeliveryFailRequest();
        failReq.setReason("Không gặp khách");

        service.reportFailure(14L, 4L, failReq);

        assertEquals(OrderStatus.READY_FOR_PICKUP, order.getStatus());
        assertEquals(Boolean.FALSE, order.getIsDelivery());
        assertEquals(15_000.0, order.getShippingFee());
        assertEquals(45_000.0, order.getTotalPrice());
    }

    @Test
    void updateAssignmentReschedulesPickupAndPushesReturnSlotByTwoSessions() {
        DeliverySession afternoon = new DeliverySession();
        afternoon.setId(2L);
        afternoon.setName("Chiều");
        afternoon.setStartTime(LocalTime.of(14, 0));
        afternoon.setEndTime(LocalTime.of(17, 0));
        afternoon.setIsActive(true);

        DeliverySession evening = new DeliverySession();
        evening.setId(3L);
        evening.setName("Tối");
        evening.setStartTime(LocalTime.of(18, 0));
        evening.setEndTime(LocalTime.of(21, 0));
        evening.setIsActive(true);

        when(deliverySessionRepository.findById(2L)).thenReturn(Optional.of(afternoon));
        when(deliverySessionRepository.findById(3L)).thenReturn(Optional.of(evening));
        when(deliverySessionRepository.findAll()).thenReturn(java.util.List.of(session, afternoon, evening));

        LocalDate today = LocalDate.now();
        order.setIsDelivery(true);
        order.setPickupDate(today);
        order.setPickupSession(evening);
        order.setReturnDate(tomorrow);
        order.setReturnSession(afternoon);

        DeliveryAssignment a = new DeliveryAssignment();
        a.setId(20L);
        a.setOrder(order);
        a.setAssignmentType("PICKUP");
        a.setDeliveryStatus(DeliveryStatus.ASSIGNED);
        a.setDeliveryStaff(shipper);
        a.setExpectedDeliveryDate(today);
        a.setDeliverySession(evening);
        when(deliveryAssignmentRepository.findByIdForUpdate(20L)).thenReturn(Optional.of(a));

        vn.edu.iuh.tiemgiatsaykkkt.dtos.request.UpdateAssignmentRequest req = new vn.edu.iuh.tiemgiatsaykkkt.dtos.request.UpdateAssignmentRequest();
        req.setDeliveryStaffId(4L);
        req.setDeliverySessionId(1L); // Sáng ngày mai -> chỉ cách Chiều ngày mai 1 buổi
        req.setExpectedDeliveryDate(tomorrow);
        req.setConfirmedWithCustomer(false);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> service.updateAssignment(20L, req));
        assertTrue(ex.getMessage().contains("không đủ 2 buổi"));

        req.setConfirmedWithCustomer(true);
        var res = service.updateAssignment(20L, req);

        assertEquals(tomorrow, res.getExpectedDeliveryDate());
        assertEquals(1L, res.getSessionId());
        assertEquals(tomorrow, order.getPickupDate());
        assertEquals(session, order.getPickupSession());
        assertEquals(tomorrow, order.getReturnDate());
        assertEquals(evening, order.getReturnSession());
        verify(orderLog).log(eq(100L), eq("RESCHEDULE"), contains("lịch giao tự dời"), anyMap());
    }

    @Test
    void updateAssignmentRejectsDeliveringTask() {
        DeliveryAssignment a = new DeliveryAssignment();
        a.setId(21L);
        a.setOrder(order);
        a.setAssignmentType("PICKUP");
        a.setDeliveryStatus(DeliveryStatus.DELIVERING);
        when(deliveryAssignmentRepository.findByIdForUpdate(21L)).thenReturn(Optional.of(a));

        vn.edu.iuh.tiemgiatsaykkkt.dtos.request.UpdateAssignmentRequest req = new vn.edu.iuh.tiemgiatsaykkkt.dtos.request.UpdateAssignmentRequest();
        req.setDeliveryStaffId(4L);
        req.setDeliverySessionId(1L);
        req.setExpectedDeliveryDate(tomorrow);

        assertThrows(IllegalArgumentException.class, () -> service.updateAssignment(21L, req));
    }

    @Test
    void startTripAllowsSameDayRegardlessOfSessionStartTime() {
        DeliverySession evening = new DeliverySession();
        evening.setId(3L);
        evening.setName("Tối");
        evening.setStartTime(LocalTime.of(23, 0));
        evening.setEndTime(LocalTime.of(23, 59));
        evening.setIsActive(true);

        DeliveryAssignment a = new DeliveryAssignment();
        a.setId(22L);
        a.setOrder(order);
        a.setAssignmentType("PICKUP");
        a.setDeliveryStatus(DeliveryStatus.ASSIGNED);
        a.setDeliveryStaff(shipper);
        a.setExpectedDeliveryDate(LocalDate.now());
        a.setDeliverySession(evening);
        when(deliveryAssignmentRepository.findByIdForUpdate(22L)).thenReturn(Optional.of(a));

        var res = service.startTrip(22L, 4L);
        assertEquals(DeliveryStatus.DELIVERING, res.getDeliveryStatus());
    }

    @Test
    void updateAssignmentAllowsCustomValidReturnSlotAndRejectsTooSoonReturnSlot() {
        DeliverySession afternoon = new DeliverySession();
        afternoon.setId(2L);
        afternoon.setName("Chiều");
        afternoon.setStartTime(LocalTime.of(14, 0));
        afternoon.setEndTime(LocalTime.of(17, 0));
        afternoon.setIsActive(true);

        DeliverySession evening = new DeliverySession();
        evening.setId(3L);
        evening.setName("Tối");
        evening.setStartTime(LocalTime.of(18, 0));
        evening.setEndTime(LocalTime.of(21, 0));
        evening.setIsActive(true);

        when(deliverySessionRepository.findById(2L)).thenReturn(Optional.of(afternoon));
        when(deliverySessionRepository.findById(3L)).thenReturn(Optional.of(evening));
        when(deliverySessionRepository.findAll()).thenReturn(java.util.List.of(session, afternoon, evening));

        LocalDate today = LocalDate.now();
        LocalDate dayAfterTomorrow = today.plusDays(2);
        order.setIsDelivery(true);
        order.setPickupDate(today);
        order.setPickupSession(evening);
        order.setReturnDate(tomorrow);
        order.setReturnSession(afternoon);

        DeliveryAssignment a = new DeliveryAssignment();
        a.setId(23L);
        a.setOrder(order);
        a.setAssignmentType("PICKUP");
        a.setDeliveryStatus(DeliveryStatus.ASSIGNED);
        a.setDeliveryStaff(shipper);
        a.setExpectedDeliveryDate(today);
        a.setDeliverySession(evening);
        when(deliveryAssignmentRepository.findByIdForUpdate(23L)).thenReturn(Optional.of(a));

        // Chọn buổi giao quá gần (Chiều ngày mai, chỉ cách Sáng ngày mai 1 buổi) -> chặn
        vn.edu.iuh.tiemgiatsaykkkt.dtos.request.UpdateAssignmentRequest bad = new vn.edu.iuh.tiemgiatsaykkkt.dtos.request.UpdateAssignmentRequest();
        bad.setDeliveryStaffId(4L);
        bad.setDeliverySessionId(1L);
        bad.setExpectedDeliveryDate(tomorrow);
        bad.setNewReturnDate(tomorrow);
        bad.setNewReturnSessionId(2L);
        bad.setConfirmedWithCustomer(true);
        assertThrows(IllegalArgumentException.class, () -> service.updateAssignment(23L, bad));

        // Chọn buổi giao Sáng ngày mốt (cách >= 2 buổi) -> lưu đúng lịch khách hẹn
        vn.edu.iuh.tiemgiatsaykkkt.dtos.request.UpdateAssignmentRequest ok = new vn.edu.iuh.tiemgiatsaykkkt.dtos.request.UpdateAssignmentRequest();
        ok.setDeliveryStaffId(4L);
        ok.setDeliverySessionId(1L);
        ok.setExpectedDeliveryDate(tomorrow);
        ok.setNewReturnDate(dayAfterTomorrow);
        ok.setNewReturnSessionId(1L);
        ok.setConfirmedWithCustomer(true);
        service.updateAssignment(23L, ok);

        assertEquals(dayAfterTomorrow, order.getReturnDate());
        assertEquals(session, order.getReturnSession());
    }
}
