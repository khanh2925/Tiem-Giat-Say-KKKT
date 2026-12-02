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
}
