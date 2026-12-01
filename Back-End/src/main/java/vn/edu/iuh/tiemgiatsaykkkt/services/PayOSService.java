package vn.edu.iuh.tiemgiatsaykkkt.services;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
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

import java.time.LocalDateTime;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
public class PayOSService {

    private static final long ORDER_CODE_SCALE = 1_000_000L;

    private final PayOS payOS;
    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentMethodRepository paymentMethodRepository;
    private final OrderLogService orderLog;

    private final String clientId;
    private final String apiKey;
    private final String checksumKey;
    private final String returnUrl;
    private final String cancelUrl;
    private final String frontendReturnUrl;
    private final Map<Long, PendingPayOS> pending = new ConcurrentHashMap<>();

    private record PendingPayOS(Long orderId, String returnPath) {
    }

    public record PayOSReturnResult(boolean success, Long orderId, String transactionNo, String status, String message, String redirectBaseUrl) {
    }

    public PayOSService(
            PayOS payOS,
            OrderRepository orderRepository,
            PaymentRepository paymentRepository,
            PaymentMethodRepository paymentMethodRepository,
            OrderLogService orderLog,
            @Value("${payos.client-id:}") String clientId,
            @Value("${payos.api-key:}") String apiKey,
            @Value("${payos.checksum-key:}") String checksumKey,
            @Value("${payos.return-url:http://localhost:8080/api/payment/payos-return}") String returnUrl,
            @Value("${payos.cancel-url:http://localhost:8080/api/payment/payos-return?cancel=true}") String cancelUrl,
            @Value("${payos.frontend-return-url:http://localhost:5173/don-cua-toi}") String frontendReturnUrl) {
        this.payOS = payOS;
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
        this.paymentMethodRepository = paymentMethodRepository;
        this.orderLog = orderLog;
        this.clientId = clientId;
        this.apiKey = apiKey;
        this.checksumKey = checksumKey;
        this.returnUrl = returnUrl;
        this.cancelUrl = cancelUrl;
        this.frontendReturnUrl = frontendReturnUrl;
    }

    public String getFrontendReturnUrl() {
        return frontendReturnUrl;
    }

    @Transactional(readOnly = true)
    public String createPaymentUrl(Long orderId, String returnPath) {
        if (isBlank(clientId) || isBlank(apiKey) || isBlank(checksumKey)) {
            throw new IllegalStateException("Chưa cấu hình PAYOS_CLIENT_ID, PAYOS_API_KEY và PAYOS_CHECKSUM_KEY trong Back-End/.env");
        }
        if (orderId == null) {
            throw new IllegalArgumentException("Mã đơn hàng là bắt buộc");
        }
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng id = " + orderId));
        validatePayableOrder(order);

        long payOsOrderCode = order.getId() * ORDER_CODE_SCALE + (System.currentTimeMillis() % ORDER_CODE_SCALE);
        int amount = (int) Math.round(order.getTotalPrice());
        // PayOS giới hạn mô tả tối đa 25 ký tự
        String description = "Thanh toan don #" + order.getId();
        if (description.length() > 25) {
            description = description.substring(0, 25);
        }

        PaymentData data = PaymentData.builder()
                .orderCode(payOsOrderCode)
                .amount(amount)
                .description(description)
                .returnUrl(returnUrl)
                .cancelUrl(cancelUrl)
                .build();

        try {
            CheckoutResponseData res = payOS.createPaymentLink(data);
            pending.put(payOsOrderCode, new PendingPayOS(order.getId(), sanitizeReturnPath(returnPath)));
            return res.getCheckoutUrl();
        } catch (Exception e) {
            throw new IllegalStateException("Không tạo được link thanh toán PayOS: " + e.getMessage(), e);
        }
    }

    @Transactional
    public PayOSReturnResult handleReturn(Long payOsOrderCode, boolean cancelled) {
        PendingPayOS info = payOsOrderCode != null ? pending.remove(payOsOrderCode) : null;
        Long orderId = info != null
                ? info.orderId()
                : (payOsOrderCode != null && payOsOrderCode >= ORDER_CODE_SCALE ? payOsOrderCode / ORDER_CODE_SCALE : null);
        String redirectBase = resolveRedirectBase(info != null ? info.returnPath() : null);

        if (cancelled) {
            return new PayOSReturnResult(false, orderId, "", "CANCELLED", "Bạn đã huỷ giao dịch thanh toán PayOS", redirectBase);
        }
        if (payOsOrderCode == null || orderId == null) {
            return new PayOSReturnResult(false, null, "", "INVALID", "Không xác định được mã đơn hàng", redirectBase);
        }

        // Luôn xác thực lại trạng thái giao dịch từ server PayOS (không tin query param trên URL)
        PaymentLinkData link;
        try {
            link = payOS.getPaymentLinkInformation(payOsOrderCode);
        } catch (Exception e) {
            return new PayOSReturnResult(false, orderId, "", "ERROR", "Không xác thực được giao dịch PayOS: " + e.getMessage(), redirectBase);
        }

        String status = link != null && link.getStatus() != null ? link.getStatus() : "";
        String txnId = link != null && link.getId() != null && !link.getId().isBlank()
                ? link.getId()
                : String.valueOf(payOsOrderCode);
        if (!"PAID".equalsIgnoreCase(status)) {
            return new PayOSReturnResult(false, orderId, txnId, status, "Giao dịch PayOS chưa hoàn tất (" + status + ")", redirectBase);
        }

        Order order = orderRepository.findById(orderId).orElse(null);
        if (order == null) {
            return new PayOSReturnResult(false, orderId, txnId, "NOT_FOUND", "Không tìm thấy đơn hàng #" + orderId, redirectBase);
        }
        int expectedAmount = (int) Math.round(order.getTotalPrice());
        if (link.getAmountPaid() != null && link.getAmountPaid() < expectedAmount) {
            return new PayOSReturnResult(false, orderId, txnId, "UNDERPAID", "Số tiền thanh toán PayOS không khớp với đơn hàng", redirectBase);
        }

        if (paymentRepository.findByOrderId(orderId) == null) {
            recordPayment(order, txnId);
        }

        return new PayOSReturnResult(true, orderId, txnId, "PAID",
                "Thanh toán PayOS thành công cho đơn #" + orderId, redirectBase);
    }

    private void validatePayableOrder(Order order) {
        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new IllegalArgumentException("Đơn hàng đã huỷ, không thể thanh toán");
        }
        if (paymentRepository.findByOrderId(order.getId()) != null) {
            throw new IllegalArgumentException("Đơn hàng " + order.getId() + " đã thanh toán rồi");
        }
        if (order.getStatus() != OrderStatus.READY_FOR_PICKUP && order.getStatus() != OrderStatus.SHIPPED) {
            throw new IllegalArgumentException("Chỉ thanh toán PayOS khi đơn đã giặt xong hoặc đã giao");
        }
        if (order.getTotalPrice() == null || order.getTotalPrice() <= 0) {
            throw new IllegalArgumentException("Số tiền thanh toán phải lớn hơn 0");
        }
    }

    private void recordPayment(Order order, String transactionId) {
        PaymentMethod method = findOrCreatePayOSMethod();
        Payment payment = new Payment();
        payment.setOrder(order);
        payment.setPaymentMethod(method);
        payment.setAmount(order.getTotalPrice());
        payment.setTransactionId(transactionId);
        payment.setPaymentDate(LocalDateTime.now());
        payment.setStatus(PaymentStatus.SUCCESS);
        paymentRepository.save(payment);

        if (order.getStatus() == OrderStatus.READY_FOR_PICKUP || order.getStatus() == OrderStatus.SHIPPED) {
            order.setStatus(OrderStatus.COMPLETED);
            if (order.getReturnedDate() == null) {
                order.setReturnedDate(LocalDateTime.now());
            }
            orderRepository.save(order);
        }

        try {
            orderLog.log(order.getId(), "PAYMENT",
                    "Thanh toán PayOS thành công " + formatVnd(payment.getAmount()) + " (mã GD: " + transactionId + ")",
                    Map.of("amount", payment.getAmount(), "method", method.getName(), "transactionId", transactionId));
        } catch (RuntimeException ex) {
            log.warn("Không ghi được nhật ký thanh toán PayOS vào MongoDB cho đơn {}: {}", order.getId(), ex.getMessage());
        }
    }

    private PaymentMethod findOrCreatePayOSMethod() {
        return paymentMethodRepository.findFirstByNameIgnoreCase("PayOS")
                .orElseGet(() -> {
                    PaymentMethod method = new PaymentMethod();
                    method.setName("PayOS");
                    method.setDescription("Cổng thanh toán VietQR PayOS");
                    method.setIsActive(true);
                    return paymentMethodRepository.save(method);
                });
    }

    private String sanitizeReturnPath(String returnPath) {
        if (returnPath == null || returnPath.isBlank()) return null;
        String trimmed = returnPath.trim();
        if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.contains("://")) return null;
        return trimmed;
    }

    private String resolveRedirectBase(String customPath) {
        if (customPath == null) return frontendReturnUrl;
        int schemeEnd = frontendReturnUrl.indexOf("://");
        int pathStart = schemeEnd >= 0 ? frontendReturnUrl.indexOf('/', schemeEnd + 3) : -1;
        String origin = pathStart >= 0 ? frontendReturnUrl.substring(0, pathStart) : frontendReturnUrl;
        return origin + customPath;
    }

    private boolean isBlank(String s) {
        return s == null || s.isBlank();
    }

    private String formatVnd(double amount) {
        return String.format("%,.0f đ", amount).replace(',', '.');
    }
}
