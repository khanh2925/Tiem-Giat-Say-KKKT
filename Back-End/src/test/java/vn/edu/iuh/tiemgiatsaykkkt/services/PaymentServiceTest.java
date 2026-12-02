package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.PaymentRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.PaymentResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Payment;
import vn.edu.iuh.tiemgiatsaykkkt.entities.PaymentMethod;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.orderlog.OrderLogService;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.DeliveryAssignmentRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.OrderRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PaymentMethodRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PaymentRepository;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {

    @Mock private PaymentRepository paymentRepository;
    @Mock private OrderRepository orderRepository;
    @Mock private PaymentMethodRepository paymentMethodRepository;
    @Mock private DeliveryAssignmentRepository deliveryAssignmentRepository;
    @Mock private OrderLogService orderLog;

    @InjectMocks
    private PaymentService paymentService;

    @Test
    void pay_khongPhaiTienMat_tuChoi() {
        Order order = new Order();
        order.setId(10L);
        order.setStatus(OrderStatus.READY_FOR_PICKUP);
        order.setTotalPrice(100000.0);

        PaymentMethod method = new PaymentMethod();
        method.setId(2L);
        method.setName("PayOS");
        method.setIsActive(true);

        when(orderRepository.findById(10L)).thenReturn(Optional.of(order));
        when(paymentRepository.findByOrderId(10L)).thenReturn(null);
        when(paymentMethodRepository.findById(2L)).thenReturn(Optional.of(method));

        PaymentRequest request = new PaymentRequest();
        request.setOrderId(10L);
        request.setPaymentMethodId(2L);
        request.setTransactionId("FAKE123");

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> paymentService.pay(request));
        assertTrue(ex.getMessage().contains("Tiền mặt"));
        verify(paymentRepository, never()).save(any());
    }

    @Test
    void pay_tienMatKhongCanMaGiaoDich_thanhCong() {
        Order order = new Order();
        order.setId(11L);
        order.setStatus(OrderStatus.READY_FOR_PICKUP);
        order.setTotalPrice(80000.0);

        PaymentMethod method = new PaymentMethod();
        method.setId(1L);
        method.setName("Tiền mặt");
        method.setIsActive(true);

        when(orderRepository.findById(11L)).thenReturn(Optional.of(order));
        when(paymentRepository.findByOrderId(11L)).thenReturn(null);
        when(paymentMethodRepository.findById(1L)).thenReturn(Optional.of(method));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(invocation -> {
            Payment p = invocation.getArgument(0);
            p.setId(101L);
            return p;
        });

        PaymentRequest request = new PaymentRequest();
        request.setOrderId(11L);
        request.setPaymentMethodId(1L);
        request.setTransactionId(null);

        PaymentResponse res = paymentService.pay(request);
        assertNotNull(res);
        assertEquals("Tiền mặt", res.getPaymentMethodName());
        assertNull(res.getTransactionId());
        assertEquals(OrderStatus.COMPLETED, order.getStatus());
    }
    @Test
    void pay_payosBiTuChoiTaiQuay() {
        Order order = new Order();
        order.setId(13L);
        order.setStatus(OrderStatus.READY_FOR_PICKUP);
        order.setTotalPrice(90000.0);

        PaymentMethod method = new PaymentMethod();
        method.setId(4L);
        method.setName("PayOS");
        method.setIsActive(true);

        when(orderRepository.findById(13L)).thenReturn(Optional.of(order));
        when(paymentRepository.findByOrderId(13L)).thenReturn(null);
        when(paymentMethodRepository.findById(4L)).thenReturn(Optional.of(method));

        PaymentRequest request = new PaymentRequest();
        request.setOrderId(13L);
        request.setPaymentMethodId(4L);
        request.setTransactionId("   fake   ");

        assertThrows(IllegalArgumentException.class, () -> paymentService.pay(request));
        verify(paymentRepository, never()).save(any());
    }

    @Test
    void pay_donGiaoHutFailed_thanhCongVaDongLuotReturn() {
        Order order = new Order();
        order.setId(14L);
        order.setStatus(OrderStatus.FAILED);
        order.setIsDelivery(true);
        order.setReceiverStreet("123 Lê Lợi");
        order.setShippingFee(15000.0);
        order.setTotalPrice(75000.0);

        PaymentMethod method = new PaymentMethod();
        method.setId(1L);
        method.setName("Tiền mặt");
        method.setIsActive(true);

        when(orderRepository.findById(14L)).thenReturn(Optional.of(order));
        when(paymentRepository.findByOrderId(14L)).thenReturn(null);
        when(paymentMethodRepository.findById(1L)).thenReturn(Optional.of(method));
        when(deliveryAssignmentRepository.closeOpen(14L, "RETURN")).thenReturn(java.util.List.of());
        when(paymentRepository.save(any(Payment.class))).thenAnswer(invocation -> {
            Payment p = invocation.getArgument(0);
            p.setId(104L);
            return p;
        });

        PaymentRequest request = new PaymentRequest();
        request.setOrderId(14L);
        request.setPaymentMethodId(1L);

        PaymentResponse res = paymentService.pay(request);
        assertEquals(60000.0, res.getAmount());
        assertEquals(OrderStatus.COMPLETED, order.getStatus());
        verify(deliveryAssignmentRepository).closeOpen(14L, "RETURN");
    }

    @Test
    void pay_doiTenPhuongThucId1_vanThuTienMatDuoc() {
        Order order = new Order();
        order.setId(15L);
        order.setStatus(OrderStatus.READY_FOR_PICKUP);
        order.setTotalPrice(50000.0);

        PaymentMethod renamedCash = new PaymentMethod();
        renamedCash.setId(PaymentService.CASH_ID);
        renamedCash.setName("Tiền mặt tại tiệm");
        renamedCash.setIsActive(true);

        when(orderRepository.findById(15L)).thenReturn(Optional.of(order));
        when(paymentRepository.findByOrderId(15L)).thenReturn(null);
        when(paymentMethodRepository.findById(PaymentService.CASH_ID)).thenReturn(Optional.of(renamedCash));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> {
            Payment p = inv.getArgument(0);
            p.setId(105L);
            return p;
        });

        PaymentRequest request = new PaymentRequest();
        request.setOrderId(15L);
        request.setPaymentMethodId(PaymentService.CASH_ID);

        PaymentResponse res = paymentService.pay(request);
        assertEquals("Tiền mặt tại tiệm", res.getPaymentMethodName());
        assertEquals(OrderStatus.COMPLETED, order.getStatus());
    }
}
