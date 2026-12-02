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
import vn.edu.iuh.tiemgiatsaykkkt.repositories.DeliveryAssignmentRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.OrderRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PaymentMethodRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PaymentRepository;
import vn.payos.PayOS;
import vn.payos.model.v2.paymentRequests.CreatePaymentLinkRequest;
import vn.payos.model.v2.paymentRequests.CreatePaymentLinkResponse;
import vn.payos.model.v2.paymentRequests.PaymentLink;
import vn.payos.model.v2.paymentRequests.PaymentLinkStatus;
import vn.payos.service.blocking.v2.paymentRequests.PaymentRequestsService;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PayOSServiceTest {

    @Mock private PayOS payOS;
    @Mock private PaymentRequestsService paymentRequests;
    @Mock private OrderRepository orderRepository;
    @Mock private PaymentRepository paymentRepository;
    @Mock private PaymentMethodRepository paymentMethodRepository;
    @Mock private DeliveryAssignmentRepository deliveryAssignmentRepository;
    @Mock private OrderLogService orderLog;

    private PayOSService service;

    @BeforeEach
    void setUp() {
        lenient().when(payOS.paymentRequests()).thenReturn(paymentRequests);
        OnlinePaymentSupport support = new OnlinePaymentSupport(orderRepository, paymentRepository, paymentMethodRepository, deliveryAssignmentRepository, orderLog);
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

    private CreatePaymentLinkResponse mockCheckout(String url) {
        CreatePaymentLinkResponse res = mock(CreatePaymentLinkResponse.class);
        when(res.getCheckoutUrl()).thenReturn(url);
        return res;
    }

    @Test
    void createPaymentUrl_successForReadyOrder() {
        Order order = sampleOrder(12L, OrderStatus.READY_FOR_PICKUP, 50_000.0);
        when(orderRepository.findById(12L)).thenReturn(Optional.of(order));
        when(paymentRepository.findByOrderId(12L)).thenReturn(null);
        CreatePaymentLinkResponse res = mockCheckout("https://pay.payos.vn/web/abc123");
        when(paymentRequests.create(any(CreatePaymentLinkRequest.class))).thenReturn(res);

        String url = service.createPaymentUrl(12L, "/employee/don-hang/12");

        assertEquals("https://pay.payos.vn/web/abc123", url);
        ArgumentCaptor<CreatePaymentLinkRequest> captor = ArgumentCaptor.forClass(CreatePaymentLinkRequest.class);
        verify(paymentRequests).create(captor.capture());
        assertEquals(50_000L, captor.getValue().getAmount());
        assertTrue(captor.getValue().getDescription().length() <= 25);
        assertEquals(12L, captor.getValue().getOrderCode() / 1_000_000L);
    }

    @Test
    void createPaymentUrl_rejectsUnfinishedOrder() {
        Order order = sampleOrder(5L, OrderStatus.PROCESSING, 30_000.0);
        when(orderRepository.findById(5L)).thenReturn(Optional.of(order));
        when(paymentRepository.findByOrderId(5L)).thenReturn(null);

        assertThrows(IllegalArgumentException.class, () -> service.createPaymentUrl(5L, null));
        verifyNoInteractions(paymentRequests);
    }

    @Test
    void handleReturn_paidRecordsPaymentAndCompletesOrder() {
        Order order = sampleOrder(7L, OrderStatus.READY_FOR_PICKUP, 2_000.0);
        when(orderRepository.findById(7L)).thenReturn(Optional.of(order));
        when(paymentRepository.findByOrderId(7L)).thenReturn(null);
        CreatePaymentLinkResponse res = mockCheckout("https://pay.payos.vn/web/xyz");
        when(paymentRequests.create(any(CreatePaymentLinkRequest.class))).thenReturn(res);

        service.createPaymentUrl(7L, "/employee/don-hang/7");
        ArgumentCaptor<CreatePaymentLinkRequest> captor = ArgumentCaptor.forClass(CreatePaymentLinkRequest.class);
        verify(paymentRequests).create(captor.capture());
        long payOsOrderCode = captor.getValue().getOrderCode();

        PaymentLink paidLink = mock(PaymentLink.class);
        when(paidLink.getId()).thenReturn("payos-link-999");
        when(paidLink.getStatus()).thenReturn(PaymentLinkStatus.PAID);
        when(paidLink.getAmountPaid()).thenReturn(2_000L);
        when(paymentRequests.get(payOsOrderCode)).thenReturn(paidLink);

        PaymentMethod method = new PaymentMethod();
        method.setName("PayOS");
        when(paymentMethodRepository.findFirstByNameIgnoreCase("PayOS")).thenReturn(Optional.of(method));

        OnlinePaymentSupport.GatewayReturnResult result = service.handleReturn(payOsOrderCode, false);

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
        OnlinePaymentSupport.GatewayReturnResult result = service.handleReturn(7_000_123L, true);

        assertFalse(result.success());
        assertEquals("CANCELLED", result.statusCode());
        verifyNoInteractions(paymentRequests);
        verify(paymentRepository, never()).save(any());
    }

    @Test
    void handleReturn_unpaidStatusRejectedAndBlocksOpenRedirect() {
        Order order = sampleOrder(9L, OrderStatus.SHIPPED, 20_000.0);
        when(orderRepository.findById(9L)).thenReturn(Optional.of(order));
        when(paymentRepository.findByOrderId(9L)).thenReturn(null);
        CreatePaymentLinkResponse res = mockCheckout("https://pay.payos.vn/web/9");
        when(paymentRequests.create(any(CreatePaymentLinkRequest.class))).thenReturn(res);

        service.createPaymentUrl(9L, "https://evil.example/phish");
        ArgumentCaptor<CreatePaymentLinkRequest> captor = ArgumentCaptor.forClass(CreatePaymentLinkRequest.class);
        verify(paymentRequests).create(captor.capture());
        long payOsOrderCode = captor.getValue().getOrderCode();

        PaymentLink pendingLink = mock(PaymentLink.class);
        when(pendingLink.getId()).thenReturn("link-9");
        when(pendingLink.getStatus()).thenReturn(PaymentLinkStatus.PENDING);
        when(paymentRequests.get(payOsOrderCode)).thenReturn(pendingLink);

        OnlinePaymentSupport.GatewayReturnResult result = service.handleReturn(payOsOrderCode, false);

        assertFalse(result.success());
        assertEquals("http://localhost:5173/don-cua-toi", result.redirectBaseUrl());
        verify(paymentRepository, never()).save(any());
    }

    @Test
    void handleReturn_homeDeliveryAtReadyForPickupKeepsStatusForShipper() {
        Order order = sampleOrder(15L, OrderStatus.READY_FOR_PICKUP, 40_000.0);
        order.setIsDelivery(true);
        when(orderRepository.findById(15L)).thenReturn(Optional.of(order));
        when(paymentRepository.findByOrderId(15L)).thenReturn(null);
        CreatePaymentLinkResponse res = mockCheckout("https://pay.payos.vn/web/15");
        when(paymentRequests.create(any(CreatePaymentLinkRequest.class))).thenReturn(res);

        service.createPaymentUrl(15L, "/don-cua-toi");
        ArgumentCaptor<CreatePaymentLinkRequest> captor = ArgumentCaptor.forClass(CreatePaymentLinkRequest.class);
        verify(paymentRequests).create(captor.capture());
        long payOsOrderCode = captor.getValue().getOrderCode();

        PaymentLink paidLink = mock(PaymentLink.class);
        when(paidLink.getId()).thenReturn("payos-home-15");
        when(paidLink.getStatus()).thenReturn(PaymentLinkStatus.PAID);
        when(paidLink.getAmountPaid()).thenReturn(40_000L);
        when(paymentRequests.get(payOsOrderCode)).thenReturn(paidLink);

        PaymentMethod method = new PaymentMethod();
        method.setName("PayOS");
        when(paymentMethodRepository.findFirstByNameIgnoreCase("PayOS")).thenReturn(Optional.of(method));

        OnlinePaymentSupport.GatewayReturnResult result = service.handleReturn(payOsOrderCode, false);

        assertTrue(result.success());
        assertEquals(OrderStatus.READY_FOR_PICKUP, order.getStatus());
        assertNull(order.getReturnedDate());
        verify(paymentRepository).save(any(Payment.class));
        verify(orderRepository, never()).save(order);
    }

    @Test
    void t8_duplicatePaymentReturnsErrorAndLogsWarning() {
        Order order = sampleOrder(16L, OrderStatus.COMPLETED, 50_000.0);
        Payment existing = new Payment();
        existing.setTransactionId("old-txn-1");
        when(orderRepository.findById(16L)).thenReturn(Optional.of(order));
        when(paymentRepository.findByOrderId(16L)).thenReturn(existing);

        long code = 16_000_111L;
        PaymentLink paidLink = deliveryLink(code, PaymentLinkStatus.PAID);
        paidLink.setId("new-txn-2");
        paidLink.setAmountPaid(50_000L);
        when(paymentRequests.get(code)).thenReturn(paidLink);

        var result = service.handleReturn(code, false);
        assertFalse(result.success());
        assertEquals("ALREADY_PAID", result.statusCode());
        verify(paymentRepository, never()).save(any());
        verify(orderLog).log(eq(16L), eq("PAYMENT_WARNING"), anyString(), anyMap());
    }

    @Test
    void t9_disabledGatewayRejectsCreatePaymentUrl() {
        PaymentMethod disabled = new PaymentMethod();
        disabled.setId(2L);
        disabled.setName("PayOS");
        disabled.setIsActive(false);
        when(paymentMethodRepository.findFirstByNameIgnoreCase("PayOS")).thenReturn(Optional.of(disabled));

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> service.createPaymentUrl(12L, "/don-cua-toi"));
        assertTrue(ex.getMessage().contains("tạm ngưng"));
        verifyNoInteractions(paymentRequests);
    }

    @Test
    void t18_failedOrderCanCreatePaymentUrl() {
        Order failed = sampleOrder(18L, OrderStatus.FAILED, 60_000.0);
        when(orderRepository.findById(18L)).thenReturn(Optional.of(failed));
        when(paymentRepository.findByOrderId(18L)).thenReturn(null);
        CreatePaymentLinkResponse res = mockCheckout("https://pay.payos.vn/web/18");
        when(paymentRequests.create(any(CreatePaymentLinkRequest.class))).thenReturn(res);

        assertEquals("https://pay.payos.vn/web/18", service.createPaymentUrl(18L, "/don-cua-toi"));
    }

    @Test
    void counterPayosOnHomeDeliveryDropsDeliveryFeeAndCompletesOrder() {
        Order order = sampleOrder(21L, OrderStatus.READY_FOR_PICKUP, 75_000.0);
        order.setIsPickup(false);
        order.setIsDelivery(true);
        order.setShippingFee(15_000.0);
        when(orderRepository.findById(21L)).thenReturn(Optional.of(order));
        when(paymentRepository.findByOrderId(21L)).thenReturn(null);
        CreatePaymentLinkResponse res = mockCheckout("https://pay.payos.vn/web/21");
        when(paymentRequests.create(any(CreatePaymentLinkRequest.class))).thenReturn(res);

        String url = service.createPaymentUrl(21L, "/employee/don-hang/21", true);
        assertEquals("https://pay.payos.vn/web/21", url);
        ArgumentCaptor<CreatePaymentLinkRequest> captor = ArgumentCaptor.forClass(CreatePaymentLinkRequest.class);
        verify(paymentRequests).create(captor.capture());
        assertEquals(60_000L, captor.getValue().getAmount());

        long code = captor.getValue().getOrderCode();
        PaymentLink paid = deliveryLink(code, PaymentLinkStatus.PAID);
        paid.setId("payos-counter-21");
        paid.setAmountPaid(60_000L);
        when(paymentRequests.get(code)).thenReturn(paid);
        PaymentMethod method = new PaymentMethod();
        method.setName("PayOS");
        when(paymentMethodRepository.findFirstByNameIgnoreCase("PayOS")).thenReturn(Optional.of(method));

        var result = service.handleReturn(code, false);
        assertTrue(result.success());
        assertFalse(order.homeDelivery());
        assertEquals(60_000.0, order.getTotalPrice());
        assertEquals(OrderStatus.COMPLETED, order.getStatus());
        verify(deliveryAssignmentRepository).closeOpen(21L, "RETURN");
    }

    @Test
    void t8_creatingSecondLinkCancelsPreviousOpenLink() {
        Order order = sampleOrder(28L, OrderStatus.READY_FOR_PICKUP, 50_000.0);
        when(orderRepository.findById(28L)).thenReturn(Optional.of(order));
        when(paymentRepository.findByOrderId(28L)).thenReturn(null);
        CreatePaymentLinkResponse first = mockCheckout("https://pay.payos.vn/web/first");
        CreatePaymentLinkResponse second = mockCheckout("https://pay.payos.vn/web/second");
        when(paymentRequests.create(any(CreatePaymentLinkRequest.class)))
                .thenReturn(first, second);

        service.createPaymentUrl(28L, "/don-cua-toi");
        ArgumentCaptor<CreatePaymentLinkRequest> captor = ArgumentCaptor.forClass(CreatePaymentLinkRequest.class);
        verify(paymentRequests, times(1)).create(captor.capture());
        long firstCode = captor.getValue().getOrderCode();

        String secondUrl = service.createPaymentUrl(28L, "/don-cua-toi");
        assertEquals("https://pay.payos.vn/web/second", secondUrl);
        verify(paymentRequests).cancel(firstCode);
    }

    @Test
    void t9_deliveryCheckoutRejectsWhenPayOSDisabled() {
        Order order = sampleOrder(29L, OrderStatus.DELIVERING, 40_000.0);
        PaymentMethod disabled = new PaymentMethod();
        disabled.setId(2L);
        disabled.setName("PayOS");
        disabled.setIsActive(false);
        when(paymentMethodRepository.findById(2L)).thenReturn(Optional.of(disabled));

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> service.deliveryCheckout(order, null, PayOSService.DeliveryAction.CREATE));
        assertTrue(ex.getMessage().contains("tạm ngưng"));
        verifyNoInteractions(paymentRequests);
    }

    @Test
    void deliveryPayosRequiresFullAmountAndKeepsOrderDelivering() {
        Order order = sampleOrder(10L, OrderStatus.DELIVERING, 30_000.0);
        CreatePaymentLinkResponse created = mockCheckout("https://pay.payos.vn/web/example");
        when(created.getQrCode()).thenReturn("mock-vietqr");
        when(paymentRequests.create(any(CreatePaymentLinkRequest.class))).thenReturn(created);
        var checkout = service.deliveryCheckout(order, null, PayOSService.DeliveryAction.CREATE);
        assertEquals("mock-vietqr", checkout.qrCode());
        assertTrue(checkout.pending());
        assertFalse(checkout.paid());
        long code = order.getDeliveryPayosCode();

        PaymentLink link = deliveryLink(code, PaymentLinkStatus.PENDING);
        when(paymentRequests.get(code)).thenReturn(link);
        assertFalse(service.deliveryCheckout(order, null, PayOSService.DeliveryAction.CREATE).paid());
        verify(paymentRequests, times(1)).create(any(CreatePaymentLinkRequest.class));
        link.setStatus(PaymentLinkStatus.PAID);
        link.setAmountPaid(29_000L);
        assertThrows(IllegalStateException.class,
                () -> service.deliveryCheckout(order, null, PayOSService.DeliveryAction.CHECK));
        verify(paymentRepository, never()).save(any());

        link.setAmountPaid(30_000L);
        when(paymentMethodRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        checkout = service.deliveryCheckout(order, null, PayOSService.DeliveryAction.CHECK);
        assertTrue(checkout.paid());
        assertFalse(checkout.pending());
        assertEquals(OrderStatus.DELIVERING, order.getStatus());
        assertEquals(PaymentStatus.SUCCESS, order.getPayment().getStatus());
        assertEquals("PayOS", order.getPayment().getPaymentMethod().getName());
    }

    @Test
    void deliveryPayosReleasesCheckoutAfterVerifiedUnpaidCancellation() {
        long code = 10_000_123L;
        Order order = sampleOrder(10L, OrderStatus.DELIVERING, 30_000.0);
        order.setDeliveryPayosCode(code);
        order.setDeliveryPayosUrl("https://pay.payos.vn/web/example");
        PaymentLink pending = deliveryLink(code, PaymentLinkStatus.PENDING);
        PaymentLink cancelled = deliveryLink(code, PaymentLinkStatus.CANCELLED);
        when(paymentRequests.get(code)).thenReturn(pending);
        when(paymentRequests.cancel(code)).thenReturn(cancelled);

        var checkout = service.deliveryCheckout(order, null, PayOSService.DeliveryAction.CANCEL);

        assertFalse(checkout.paid());
        assertFalse(checkout.pending());
        assertNull(order.getDeliveryPayosCode());
        verify(paymentRepository, never()).save(any());
    }

    @Test
    void deliveryPayosAutoCancelsPendingLinkWhenOrderAlreadyPaid() {
        long code = 10_000_456L;
        Order order = sampleOrder(10L, OrderStatus.DELIVERING, 30_000.0);
        order.setDeliveryPayosCode(code);
        order.setDeliveryPayosUrl("https://pay.payos.vn/web/pending");
        Payment existing = new Payment();
        existing.setAmount(30_000.0);
        existing.setStatus(PaymentStatus.SUCCESS);

        PaymentLink pending = deliveryLink(code, PaymentLinkStatus.PENDING);
        PaymentLink cancelled = deliveryLink(code, PaymentLinkStatus.CANCELLED);
        when(paymentRequests.get(code)).thenReturn(pending);
        when(paymentRequests.cancel(code)).thenReturn(cancelled);

        var checkout = service.deliveryCheckout(order, existing, PayOSService.DeliveryAction.CHECK);

        assertTrue(checkout.paid());
        assertFalse(checkout.pending());
        assertNull(order.getDeliveryPayosUrl());
        assertNull(order.getDeliveryPayosCode());
        verify(paymentRequests).cancel(code);
    }

    @Test
    void deliveryPayosLogsWarningAndAlertsShipperOnDuplicatePaid() {
        long code = 10_000_789L;
        Order order = sampleOrder(10L, OrderStatus.DELIVERING, 30_000.0);
        order.setDeliveryPayosCode(code);
        order.setDeliveryPayosUrl("https://pay.payos.vn/web/dup");
        Payment existing = new Payment();
        existing.setAmount(30_000.0);
        existing.setStatus(PaymentStatus.SUCCESS);
        existing.setTransactionId("old-online-txn");

        PaymentLink paidLink = deliveryLink(code, PaymentLinkStatus.PAID);
        paidLink.setId("shipper-payos-txn");
        paidLink.setAmountPaid(30_000L);
        when(paymentRequests.get(code)).thenReturn(paidLink);

        var checkout = service.deliveryCheckout(order, existing, PayOSService.DeliveryAction.CHECK);

        assertTrue(checkout.paid());
        assertFalse(checkout.pending());
        assertNotNull(checkout.warning());
        assertTrue(checkout.warning().contains("hoàn tiền"));
        verify(orderLog).log(eq(10L), eq("PAYMENT_WARNING"), contains("Khách trả 2 lần, cần hoàn tiền"), anyMap());
        verify(paymentRepository, never()).save(any());
    }

    @Test
    void deliveryPayosReturnRedirectsToPublicResultPage() {
        long code = 10_000_999L;
        Order order = sampleOrder(10L, OrderStatus.DELIVERING, 30_000.0);
        order.setDeliveryPayosCode(code);
        order.setDeliveryPayosUrl("https://pay.payos.vn/web/ship");
        when(orderRepository.findByDeliveryPayosCodeForUpdate(10L, code)).thenReturn(Optional.of(order));

        PaymentLink paidLink = deliveryLink(code, PaymentLinkStatus.PAID);
        paidLink.setAmountPaid(30_000L);
        when(paymentRequests.get(code)).thenReturn(paidLink);
        when(paymentMethodRepository.save(any())).thenAnswer(i -> i.getArgument(0));

        var result = service.handleReturn(code, false);

        assertTrue(result.success());
        assertEquals("http://localhost:5173/ket-qua-thanh-toan", result.redirectBaseUrl());
    }

    private PaymentLink deliveryLink(long code, PaymentLinkStatus status) {
        PaymentLink link = new PaymentLink();
        link.setId("payos-link");
        link.setOrderCode(code);
        link.setStatus(status);
        link.setAmountPaid(0L);
        return link;
    }
}
