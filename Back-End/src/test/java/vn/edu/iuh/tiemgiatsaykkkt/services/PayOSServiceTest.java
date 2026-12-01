package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Payment;
import vn.edu.iuh.tiemgiatsaykkkt.entities.PaymentMethod;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.PaymentStatus;
import vn.edu.iuh.tiemgiatsaykkkt.orderlog.OrderLogService;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.OrderRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PaymentMethodRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PaymentRepository;
import vn.payos.PayOS;
import vn.payos.type.CheckoutResponseData;
import vn.payos.type.PaymentData;
import vn.payos.type.PaymentLinkData;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PayOSServiceTest {

    @Mock private PayOS payOS;
    @Mock private OrderRepository orderRepository;
    @Mock private PaymentRepository paymentRepository;
    @Mock private PaymentMethodRepository paymentMethodRepository;
    @Mock private OrderLogService orderLog;

    private PayOSService service;

    @BeforeEach
    void setUp() {
        OnlinePaymentSupport support = new OnlinePaymentSupport(orderRepository, paymentRepository, paymentMethodRepository, orderLog);
        service = new PayOSService(
                payOS,
                support,
                "test-client-id",
                "test-api-key",
                "test-checksum-key",
                "http://localhost:8080/api/payment/payos-return",
                "http://localhost:8080/api/payment/payos-return?cancel=true",
                "http://localhost:5173/don-cua-toi"
        );
    }

    private Order sampleOrder(Long id, OrderStatus status, double total) {
        Order order = new Order();
        order.setId(id);
        order.setStatus(status);
        order.setTotalPrice(total);
        return order;
    }

    private CheckoutResponseData mockCheckout(String url) {
        CheckoutResponseData checkout = mock(CheckoutResponseData.class);
        when(checkout.getCheckoutUrl()).thenReturn(url);
        return checkout;
    }

    @Test
    void createPaymentUrl_successForReadyOrder() throws Exception {
        Order order = sampleOrder(12L, OrderStatus.READY_FOR_PICKUP, 50_000.0);
        when(orderRepository.findById(12L)).thenReturn(Optional.of(order));
        when(paymentRepository.findByOrderId(12L)).thenReturn(null);
        CheckoutResponseData checkout = mockCheckout("https://pay.payos.vn/web/abc123");
        when(payOS.createPaymentLink(any(PaymentData.class))).thenReturn(checkout);

        String url = service.createPaymentUrl(12L, "/employee/don-hang/12");

        assertEquals("https://pay.payos.vn/web/abc123", url);
        ArgumentCaptor<PaymentData> captor = ArgumentCaptor.forClass(PaymentData.class);
        verify(payOS).createPaymentLink(captor.capture());
        assertEquals(50_000, captor.getValue().getAmount());
        assertTrue(captor.getValue().getDescription().length() <= 25);
        assertEquals(12L, captor.getValue().getOrderCode() / 1_000_000L);
    }

    @Test
    void createPaymentUrl_rejectsUnfinishedOrder() {
        Order order = sampleOrder(5L, OrderStatus.PROCESSING, 30_000.0);
        when(orderRepository.findById(5L)).thenReturn(Optional.of(order));
        when(paymentRepository.findByOrderId(5L)).thenReturn(null);

        assertThrows(IllegalArgumentException.class, () -> service.createPaymentUrl(5L, null));
        verifyNoInteractions(payOS);
    }

    @Test
    void handleReturn_paidRecordsPaymentAndCompletesOrder() throws Exception {
        Order order = sampleOrder(7L, OrderStatus.READY_FOR_PICKUP, 2_000.0);
        when(orderRepository.findById(7L)).thenReturn(Optional.of(order));
        when(paymentRepository.findByOrderId(7L)).thenReturn(null);
        CheckoutResponseData checkout = mockCheckout("https://pay.payos.vn/web/xyz");
        when(payOS.createPaymentLink(any(PaymentData.class))).thenReturn(checkout);

        service.createPaymentUrl(7L, "/employee/don-hang/7");
        ArgumentCaptor<PaymentData> captor = ArgumentCaptor.forClass(PaymentData.class);
        verify(payOS).createPaymentLink(captor.capture());
        long payOsOrderCode = captor.getValue().getOrderCode();

        PaymentLinkData paidLink = mock(PaymentLinkData.class);
        when(paidLink.getId()).thenReturn("payos-link-999");
        when(paidLink.getStatus()).thenReturn("PAID");
        when(paidLink.getAmountPaid()).thenReturn(2_000);
        when(payOS.getPaymentLinkInformation(payOsOrderCode)).thenReturn(paidLink);

        PaymentMethod method = new PaymentMethod();
        method.setName("PayOS");
        when(paymentMethodRepository.findFirstByNameIgnoreCase("PayOS")).thenReturn(Optional.of(method));

        PayOSService.PayOSReturnResult result = service.handleReturn(payOsOrderCode, false);

        assertTrue(result.success());
        assertEquals(7L, result.orderId());
        assertEquals("payos-link-999", result.transactionNo());
        assertEquals("http://localhost:5173/employee/don-hang/7", result.redirectBaseUrl());
        assertEquals(OrderStatus.COMPLETED, order.getStatus());
        assertNotNull(order.getReturnedDate());
        ArgumentCaptor<Payment> paymentCaptor = ArgumentCaptor.forClass(Payment.class);
        verify(paymentRepository).save(paymentCaptor.capture());
        assertEquals(PaymentStatus.SUCCESS, paymentCaptor.getValue().getStatus());
        assertEquals("payos-link-999", paymentCaptor.getValue().getTransactionId());
    }

    @Test
    void handleReturn_cancelledDoesNotRecordPayment() {
        PayOSService.PayOSReturnResult result = service.handleReturn(7_000_123L, true);

        assertFalse(result.success());
        assertEquals("CANCELLED", result.status());
        verifyNoInteractions(payOS);
        verify(paymentRepository, never()).save(any());
    }

    @Test
    void handleReturn_unpaidStatusRejectedAndBlocksOpenRedirect() throws Exception {
        Order order = sampleOrder(9L, OrderStatus.SHIPPED, 20_000.0);
        when(orderRepository.findById(9L)).thenReturn(Optional.of(order));
        when(paymentRepository.findByOrderId(9L)).thenReturn(null);
        CheckoutResponseData checkout = mockCheckout("https://pay.payos.vn/web/9");
        when(payOS.createPaymentLink(any(PaymentData.class))).thenReturn(checkout);

        service.createPaymentUrl(9L, "https://evil.example/phish");
        ArgumentCaptor<PaymentData> captor = ArgumentCaptor.forClass(PaymentData.class);
        verify(payOS).createPaymentLink(captor.capture());
        long payOsOrderCode = captor.getValue().getOrderCode();

        PaymentLinkData pendingLink = mock(PaymentLinkData.class);
        when(pendingLink.getId()).thenReturn("link-9");
        when(pendingLink.getStatus()).thenReturn("PENDING");
        when(payOS.getPaymentLinkInformation(payOsOrderCode)).thenReturn(pendingLink);

        PayOSService.PayOSReturnResult result = service.handleReturn(payOsOrderCode, false);

        assertFalse(result.success());
        assertEquals("http://localhost:5173/don-cua-toi", result.redirectBaseUrl());
        verify(paymentRepository, never()).save(any());
    }
}
