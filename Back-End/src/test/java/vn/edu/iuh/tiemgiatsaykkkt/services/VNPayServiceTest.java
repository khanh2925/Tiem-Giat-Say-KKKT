package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpServletRequest;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Payment;
import vn.edu.iuh.tiemgiatsaykkkt.entities.PaymentMethod;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.PaymentStatus;
import vn.edu.iuh.tiemgiatsaykkkt.orderlog.OrderLogService;
import vn.edu.iuh.tiemgiatsaykkkt.payments.VNPayUtil;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.DeliveryAssignmentRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.OrderRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PaymentMethodRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PaymentRepository;

import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class VNPayServiceTest {

    private static final String SECRET = "TEST_VNPAY_HASH_SECRET_KEY_123456";
    private static final String TMN = "TESTTMNCODE";

    @Mock private OrderRepository orderRepository;
    @Mock private PaymentRepository paymentRepository;
    @Mock private PaymentMethodRepository paymentMethodRepository;
    @Mock private DeliveryAssignmentRepository deliveryAssignmentRepository;
    @Mock private OrderLogService orderLog;

    private VNPayService vnPayService;

    @BeforeEach
    void setUp() {
        OnlinePaymentSupport support = new OnlinePaymentSupport(orderRepository, paymentRepository, paymentMethodRepository, deliveryAssignmentRepository, orderLog);
        vnPayService = new VNPayService(
                support,
                TMN, SECRET,
                "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html",
                "http://localhost:8080/api/payment/vnpay-return",
                "http://localhost:5173/don-cua-toi"
        );
    }

    @Test
    void createPaymentUrlBuildsSignedUrlWithAmountMultipliedBy100() {
        Order order = new Order();
        order.setId(5L);
        order.setStatus(OrderStatus.READY_FOR_PICKUP);
        order.setTotalPrice(70_000.0);

        when(orderRepository.findById(5L)).thenReturn(Optional.of(order));
        when(paymentRepository.findByOrderId(5L)).thenReturn(null);

        MockHttpServletRequest req = new MockHttpServletRequest();
        req.setRemoteAddr("0:0:0:0:0:0:0:1");

        String url = vnPayService.createPaymentUrl(5L, req);

        assertTrue(url.startsWith("https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?"));
        assertTrue(url.contains("vnp_TmnCode=TESTTMNCODE"));
        assertTrue(url.contains("vnp_Amount=7000000"));
        assertTrue(url.contains("vnp_IpAddr=127.0.0.1"));
        assertTrue(url.contains("vnp_SecureHash="));
    }

    @Test
    void handleReturnValidatesSignatureAndCompletesPayment() {
        Order order = new Order();
        order.setId(5L);
        order.setStatus(OrderStatus.READY_FOR_PICKUP);
        order.setTotalPrice(70_000.0);

        PaymentMethod vnpayMethod = new PaymentMethod();
        vnpayMethod.setId(4L);
        vnpayMethod.setName("VNPay");
        vnpayMethod.setIsActive(true);

        when(orderRepository.findById(5L)).thenReturn(Optional.of(order));
        when(paymentRepository.findByOrderId(5L)).thenReturn(null);
        when(paymentMethodRepository.findFirstByNameIgnoreCase("VNPay")).thenReturn(Optional.of(vnpayMethod));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> inv.getArgument(0));

        Map<String, String> params = new TreeMap<>();
        params.put("vnp_TmnCode", TMN);
        params.put("vnp_Amount", "7000000");
        params.put("vnp_TxnRef", "5_1700000000000");
        params.put("vnp_ResponseCode", "00");
        params.put("vnp_TransactionStatus", "00");
        params.put("vnp_TransactionNo", "14567890");
        String hash = VNPayUtil.hmacSHA512(SECRET, VNPayUtil.buildQueryAndHashData(params).hashData());
        params.put("vnp_SecureHash", hash);

        OnlinePaymentSupport.GatewayReturnResult result = vnPayService.handleReturn(params);

        assertTrue(result.success());
        assertEquals(5L, result.orderId());
        assertEquals(OrderStatus.COMPLETED, order.getStatus());

        ArgumentCaptor<Payment> paymentCaptor = ArgumentCaptor.forClass(Payment.class);
        verify(paymentRepository).save(paymentCaptor.capture());
        assertEquals(PaymentStatus.SUCCESS, paymentCaptor.getValue().getStatus());
        assertEquals("14567890", paymentCaptor.getValue().getTransactionId());
    }

    @Test
    void handleReturnRejectsTamperedSignature() {
        Map<String, String> params = new TreeMap<>();
        params.put("vnp_TxnRef", "5_1700000000000");
        params.put("vnp_Amount", "7000000");
        params.put("vnp_ResponseCode", "00");
        params.put("vnp_SecureHash", "tampered_invalid_hash");

        OnlinePaymentSupport.GatewayReturnResult result = vnPayService.handleReturn(params);

        assertFalse(result.success());
        assertEquals("97", result.statusCode());
        verify(paymentRepository, never()).save(any());
    }

    @Test
    void handleReturnRejectsCancelledTransactionCode24() {
        Map<String, String> params = new TreeMap<>();
        params.put("vnp_TmnCode", TMN);
        params.put("vnp_TxnRef", "5_1700000000000");
        params.put("vnp_ResponseCode", "24");
        params.put("vnp_TransactionStatus", "02");
        String hash = VNPayUtil.hmacSHA512(SECRET, VNPayUtil.buildQueryAndHashData(params).hashData());
        params.put("vnp_SecureHash", hash);

        OnlinePaymentSupport.GatewayReturnResult result = vnPayService.handleReturn(params);

        assertFalse(result.success());
        assertEquals("24", result.statusCode());
        verify(paymentRepository, never()).save(any());
    }

    @Test
    void handleReturnRejectsMismatchedAmount() {
        Order order = new Order();
        order.setId(5L);
        order.setStatus(OrderStatus.READY_FOR_PICKUP);
        order.setTotalPrice(70_000.0);
        when(orderRepository.findById(5L)).thenReturn(Optional.of(order));

        Map<String, String> params = new TreeMap<>();
        params.put("vnp_TmnCode", TMN);
        params.put("vnp_TxnRef", "5_1700000000000");
        params.put("vnp_Amount", "1000000");
        params.put("vnp_ResponseCode", "00");
        params.put("vnp_TransactionStatus", "00");
        String hash = VNPayUtil.hmacSHA512(SECRET, VNPayUtil.buildQueryAndHashData(params).hashData());
        params.put("vnp_SecureHash", hash);

        OnlinePaymentSupport.GatewayReturnResult result = vnPayService.handleReturn(params);

        assertFalse(result.success());
        assertEquals("04", result.statusCode());
        verify(paymentRepository, never()).save(any());
    }

    @Test
    void createPaymentUrlRejectsUnfinishedOrderStatuses() {
        Order pending = new Order();
        pending.setId(1L);
        pending.setStatus(OrderStatus.PENDING_PAYMENT);
        pending.setTotalPrice(110_000.0);
        when(orderRepository.findById(1L)).thenReturn(Optional.of(pending));
        when(paymentRepository.findByOrderId(1L)).thenReturn(null);

        MockHttpServletRequest req = new MockHttpServletRequest();
        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> vnPayService.createPaymentUrl(1L, req));
        assertEquals("Chỉ thanh toán VNPay khi đơn đã giặt xong hoặc đã giao", ex.getMessage());
    }

    @Test
    void handleReturnUsesSafeCustomReturnPathAndRejectsExternalUrls() {
        Order order = new Order();
        order.setId(10L);
        order.setStatus(OrderStatus.READY_FOR_PICKUP);
        order.setTotalPrice(150_000.0);
        when(orderRepository.findById(10L)).thenReturn(Optional.of(order));
        when(paymentRepository.findByOrderId(10L)).thenReturn(null);

        MockHttpServletRequest req = new MockHttpServletRequest();
        String url = vnPayService.createPaymentUrl(10L, "/employee/don-hang/10", req);
        String txnRef = url.replaceAll(".*vnp_TxnRef=([^&]+).*", "$1");

        Map<String, String> params = new TreeMap<>();
        params.put("vnp_TmnCode", TMN);
        params.put("vnp_TxnRef", txnRef);
        params.put("vnp_ResponseCode", "24");
        params.put("vnp_TransactionStatus", "02");
        params.put("vnp_SecureHash", VNPayUtil.hmacSHA512(SECRET, VNPayUtil.buildQueryAndHashData(params).hashData()));

        OnlinePaymentSupport.GatewayReturnResult staffResult = vnPayService.handleReturn(params);
        assertEquals("http://localhost:5173/employee/don-hang/10", staffResult.redirectBaseUrl());

        // URL ngoài phải bị bỏ qua, quay về frontendReturnUrl mặc định
        String evilUrl = vnPayService.createPaymentUrl(10L, "https://evil.example/phish", req);
        String evilTxnRef = evilUrl.replaceAll(".*vnp_TxnRef=([^&]+).*", "$1");
        Map<String, String> evilParams = new TreeMap<>();
        evilParams.put("vnp_TmnCode", TMN);
        evilParams.put("vnp_TxnRef", evilTxnRef);
        evilParams.put("vnp_ResponseCode", "24");
        evilParams.put("vnp_TransactionStatus", "02");
        evilParams.put("vnp_SecureHash", VNPayUtil.hmacSHA512(SECRET, VNPayUtil.buildQueryAndHashData(evilParams).hashData()));

        OnlinePaymentSupport.GatewayReturnResult fallbackResult = vnPayService.handleReturn(evilParams);
        assertEquals("http://localhost:5173/don-cua-toi", fallbackResult.redirectBaseUrl());
    }
}
