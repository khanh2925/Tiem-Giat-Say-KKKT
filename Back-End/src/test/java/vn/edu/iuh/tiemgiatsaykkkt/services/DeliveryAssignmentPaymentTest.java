package vn.edu.iuh.tiemgiatsaykkkt.services;

import com.fasterxml.jackson.databind.node.BooleanNode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.DeliverConfirmRequest;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliveryAssignment;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Employee;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Payment;
import vn.edu.iuh.tiemgiatsaykkkt.entities.PaymentMethod;
import vn.edu.iuh.tiemgiatsaykkkt.enums.DeliveryStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.PaymentStatus;
import vn.edu.iuh.tiemgiatsaykkkt.orderlog.OrderLogService;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.*;
import vn.edu.iuh.tiemgiatsaykkkt.services.PayOSService.DeliveryAction;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DeliveryAssignmentPaymentTest {
    @Mock private DeliveryAssignmentRepository assignments;
    @Mock private DeliveryImageRepository images;
    @Mock private OrderRepository orders;
    @Mock private PaymentRepository payments;
    @Mock private PaymentMethodRepository methods;
    @Mock private OrderDetailRepository details;
    @Mock private OrderLogService orderLog;
    @Mock private PayOSService payos;

    private DeliveryAssignmentService service;
    private final Order order = new Order();
    private final DeliveryAssignment trip = new DeliveryAssignment();

    @BeforeEach
    void setUp() {
        service = new DeliveryAssignmentService(assignments, images, orders, null, null, null,
                payments, methods, payos, details, orderLog);
        order.setId(12L);
        order.setStatus(OrderStatus.DELIVERING);
        order.setTotalPrice(50_000.0);
        var shipper = new Employee();
        shipper.setId(4L);
        trip.setId(1L);
        trip.setAssignmentType("RETURN");
        trip.setDeliveryStatus(DeliveryStatus.DELIVERING);
        trip.setDeliveryStaff(shipper);
        trip.setOrder(order);
        when(assignments.findByIdForUpdate(1L)).thenReturn(Optional.of(trip));
    }

    @Test
    void unpaidDeliveryRejectsMissingCashConfirmationAndUnverifiedPayos() {
        when(orders.findByIdForUpdate(12L)).thenReturn(Optional.of(order));
        assertThrows(IllegalArgumentException.class, () -> service.confirmDeliver(1L, 4L, null));
        assertThrows(IllegalArgumentException.class, () -> service.confirmDeliver(1L, 4L,
                request(DeliverConfirmRequest.PaymentMethod.CASH, false)));
        assertThrows(IllegalArgumentException.class, () -> service.confirmDeliver(1L, 4L,
                request(DeliverConfirmRequest.PaymentMethod.PAYOS, true)));
        assertEquals(OrderStatus.DELIVERING, order.getStatus());
        assertEquals(DeliveryStatus.DELIVERING, trip.getDeliveryStatus());
        verify(payments, never()).save(any());
        verify(assignments, never()).save(any());
    }

    @Test
    void confirmedCashRecordsPaymentBeforeCompletingDelivery() {
        when(orders.findByIdForUpdate(12L)).thenReturn(Optional.of(order));
        var cash = new PaymentMethod();
        cash.setId(PaymentService.CASH_ID);
        cash.setName("Tiền mặt tại nhà");
        cash.setIsActive(true);
        when(methods.findById(PaymentService.CASH_ID)).thenReturn(Optional.of(cash));
        when(assignments.save(trip)).thenReturn(trip);
        when(payments.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        service.confirmDeliver(1L, 4L, request(DeliverConfirmRequest.PaymentMethod.CASH, true));

        var captured = ArgumentCaptor.forClass(Payment.class);
        var inOrder = inOrder(payments, orders);
        inOrder.verify(payments).save(captured.capture());
        inOrder.verify(orders).save(order);
        assertEquals(PaymentStatus.SUCCESS, captured.getValue().getStatus());
        assertEquals(50_000.0, captured.getValue().getAmount());
        assertSame(cash, captured.getValue().getPaymentMethod());
        assertEquals(OrderStatus.COMPLETED, order.getStatus());
        assertEquals(DeliveryStatus.DELIVERED, trip.getDeliveryStatus());
    }

    @Test
    void successfulExistingPaymentCompletesWithoutCollectingAgain() {
        when(orders.findByIdForUpdate(12L)).thenReturn(Optional.of(order));
        var payment = new Payment();
        payment.setAmount(50_000.0);
        payment.setStatus(PaymentStatus.SUCCESS);
        when(payments.findByOrderId(12L)).thenReturn(payment);
        when(assignments.save(trip)).thenReturn(trip);

        service.confirmDeliver(1L, 4L, null);

        assertEquals(OrderStatus.COMPLETED, order.getStatus());
        verify(payments, never()).save(any());
        verify(assignments).closeOpen(12L, "RETURN");
    }

    @Test
    void cannotConfirmCashWithAnOpenPayosLink() {
        when(orders.findByIdForUpdate(12L)).thenReturn(Optional.of(order));
        order.setDeliveryPayosUrl("https://pay.payos.vn/web/example");
        assertThrows(IllegalArgumentException.class, () -> service.confirmDeliver(1L, 4L,
                request(DeliverConfirmRequest.PaymentMethod.CASH, true)));
        verify(payments, never()).save(any());
    }

    @Test
    void paidOrderWithOpenPayosLinkAutoCancelsAndCompletes() {
        when(orders.findByIdForUpdate(12L)).thenReturn(Optional.of(order));
        order.setDeliveryPayosUrl("https://pay.payos.vn/web/example");
        var payment = new Payment();
        payment.setAmount(50_000.0);
        payment.setStatus(PaymentStatus.SUCCESS);
        when(payments.findByOrderId(12L)).thenReturn(payment);
        when(assignments.save(trip)).thenReturn(trip);

        service.confirmDeliver(1L, 4L, null);

        verify(payos).deliveryCheckout(order, payment, DeliveryAction.CANCEL);
        assertEquals(OrderStatus.COMPLETED, order.getStatus());
    }

    @Test
    void anotherShipperCannotCreatePayosLink() {
        assertThrows(IllegalArgumentException.class, () -> service.deliveryPayos(1L, 5L, DeliveryAction.CREATE));
        verifyNoInteractions(payos);
    }

    private DeliverConfirmRequest request(DeliverConfirmRequest.PaymentMethod method, boolean confirmed) {
        var request = new DeliverConfirmRequest();
        request.setPaymentMethod(method);
        request.readPaymentConfirmation(BooleanNode.valueOf(confirmed));
        return request;
    }
}
