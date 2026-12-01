package vn.edu.iuh.tiemgiatsaykkkt.services;

import jakarta.servlet.http.HttpServletRequest;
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
import vn.edu.iuh.tiemgiatsaykkkt.payments.VNPayUtil;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.OrderRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PaymentMethodRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PaymentRepository;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
public class VNPayService {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter VNP_DATE_FMT = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");
    private static final String VNP_VERSION = "2.1.0";
    private static final String VNP_COMMAND = "pay";
    private static final String VNP_CURRENCY = "VND";
    private static final String SUCCESS_CODE = "00";

    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentMethodRepository paymentMethodRepository;
    private final OrderLogService orderLog;

    private final String tmnCode;
    private final String hashSecret;
    private final String payUrl;
    private final String returnUrl;
    private final String frontendReturnUrl;
    private final Map<String, String> returnPaths = new ConcurrentHashMap<>();

    public VNPayService(
            OrderRepository orderRepository,
            PaymentRepository paymentRepository,
            PaymentMethodRepository paymentMethodRepository,
            OrderLogService orderLog,
            @Value("${vnpay.tmn-code}") String tmnCode,
            @Value("${vnpay.hash-secret}") String hashSecret,
            @Value("${vnpay.pay-url}") String payUrl,
            @Value("${vnpay.return-url}") String returnUrl,
            @Value("${vnpay.frontend-return-url:http://localhost:5173/don-cua-toi}") String frontendReturnUrl) {
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
        this.paymentMethodRepository = paymentMethodRepository;
        this.orderLog = orderLog;
        this.tmnCode = tmnCode;
        this.hashSecret = hashSecret;
        this.payUrl = payUrl;
        this.returnUrl = returnUrl;
        this.frontendReturnUrl = frontendReturnUrl;
    }

    public String getFrontendReturnUrl() {
        return frontendReturnUrl;
    }

    public record VNPayReturnResult(boolean success, Long orderId, String transactionNo, String responseCode, String message, String redirectBaseUrl) {
    }

    @Transactional(readOnly = true)
    public String createPaymentUrl(Long orderId, HttpServletRequest request) {
        return createPaymentUrl(orderId, null, request);
    }

    @Transactional(readOnly = true)
    public String createPaymentUrl(Long orderId, String returnPath, HttpServletRequest request) {
        if (tmnCode == null || tmnCode.isBlank() || hashSecret == null || hashSecret.isBlank()) {
            throw new IllegalStateException("Chưa cấu hình VNPAY_TMN_CODE và VNPAY_HASH_SECRET trong Back-End/.env");
        }
        if (orderId == null) {
            throw new IllegalArgumentException("Mã đơn hàng là bắt buộc");
        }
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng id = " + orderId));
        validatePayableOrder(order);

        Map<String, String> vnpParams = buildVnpParams(order, VNPayUtil.getClientIp(request));
        String safePath = sanitizeReturnPath(returnPath);
        if (safePath != null) {
            returnPaths.put(vnpParams.get("vnp_TxnRef"), safePath);
        }
        VNPayUtil.SignedQuery signed = VNPayUtil.buildQueryAndHashData(vnpParams);
        String secureHash = VNPayUtil.hmacSHA512(hashSecret, signed.hashData());
        return payUrl + "?" + signed.queryString() + "&vnp_SecureHash=" + secureHash;
    }

    @Transactional
    public VNPayReturnResult handleReturn(Map<String, String> params) {
        String responseCode = params.getOrDefault("vnp_ResponseCode", "");
        String transactionStatus = params.getOrDefault("vnp_TransactionStatus", SUCCESS_CODE);
        String transactionNo = params.getOrDefault("vnp_TransactionNo", "");
        String txnRef = params.get("vnp_TxnRef");
        Long orderId = extractOrderId(txnRef);
        String redirectBase = resolveRedirectBase(txnRef);

        if (!VNPayUtil.verifySignature(params, hashSecret)) {
            return new VNPayReturnResult(false, orderId, transactionNo, "97", "Chữ ký xác thực VNPay không hợp lệ", redirectBase);
        }
        if (orderId == null) {
            return new VNPayReturnResult(false, null, transactionNo, "01", "Không xác định được mã đơn hàng", redirectBase);
        }
        if (!SUCCESS_CODE.equals(responseCode) || !SUCCESS_CODE.equals(transactionStatus)) {
            String msg = "24".equals(responseCode)
                    ? "Bạn đã huỷ giao dịch thanh toán VNPay"
                    : "Thanh toán VNPay thất bại (mã lỗi " + responseCode + ")";
            return new VNPayReturnResult(false, orderId, transactionNo, responseCode, msg, redirectBase);
        }

        Order order = orderRepository.findById(orderId).orElse(null);
        if (order == null) {
            return new VNPayReturnResult(false, orderId, transactionNo, "01", "Không tìm thấy đơn hàng #" + orderId, redirectBase);
        }
        if (!isMatchingAmount(params.get("vnp_Amount"), order.getTotalPrice())) {
            return new VNPayReturnResult(false, orderId, transactionNo, "04", "Số tiền thanh toán không khớp với đơn hàng", redirectBase);
        }

        // Idempotent: nếu đã ghi nhận thanh toán thành công trước đó thì trả thành công luôn
        if (paymentRepository.findByOrderId(orderId) == null) {
            String txnId = transactionNo.isBlank() ? txnRef : transactionNo;
            recordPayment(order, txnId);
        }

        return new VNPayReturnResult(true, orderId, transactionNo, SUCCESS_CODE,
                "Thanh toán VNPay thành công cho đơn #" + orderId, redirectBase);
    }

    private void validatePayableOrder(Order order) {
        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new IllegalArgumentException("Đơn hàng đã huỷ, không thể thanh toán");
        }
        if (paymentRepository.findByOrderId(order.getId()) != null) {
            throw new IllegalArgumentException("Đơn hàng " + order.getId() + " đã thanh toán rồi");
        }
        if (order.getStatus() != OrderStatus.READY_FOR_PICKUP && order.getStatus() != OrderStatus.SHIPPED) {
            throw new IllegalArgumentException("Chỉ thanh toán VNPay khi đơn đã giặt xong hoặc đã giao");
        }
        if (order.getTotalPrice() == null || order.getTotalPrice() <= 0) {
            throw new IllegalArgumentException("Số tiền thanh toán phải lớn hơn 0");
        }
    }

    private Map<String, String> buildVnpParams(Order order, String clientIp) {
        long amountVnd = Math.round(order.getTotalPrice());
        ZonedDateTime now = ZonedDateTime.now(VN_ZONE);

        Map<String, String> params = new TreeMap<>();
        params.put("vnp_Version", VNP_VERSION);
        params.put("vnp_Command", VNP_COMMAND);
        params.put("vnp_TmnCode", tmnCode);
        params.put("vnp_Amount", String.valueOf(amountVnd * 100L));
        params.put("vnp_CurrCode", VNP_CURRENCY);
        params.put("vnp_TxnRef", order.getId() + "_" + System.currentTimeMillis());
        params.put("vnp_OrderInfo", "Thanh toan don giat say " + order.getId());
        params.put("vnp_OrderType", "other");
        params.put("vnp_Locale", "vn");
        params.put("vnp_ReturnUrl", returnUrl);
        params.put("vnp_IpAddr", clientIp);
        params.put("vnp_CreateDate", now.format(VNP_DATE_FMT));
        params.put("vnp_ExpireDate", now.plusMinutes(15).format(VNP_DATE_FMT));
        return params;
    }

    private void recordPayment(Order order, String transactionId) {
        PaymentMethod method = findOrCreateVNPayMethod();
        Payment payment = new Payment();
        payment.setOrder(order);
        payment.setPaymentMethod(method);
        payment.setAmount(order.getTotalPrice());
        payment.setTransactionId(transactionId);
        payment.setPaymentDate(LocalDateTime.now());
        payment.setStatus(PaymentStatus.SUCCESS);
        paymentRepository.save(payment);

        // Chỉ hoàn tất đơn khi đơn đã giặt xong (READY_FOR_PICKUP) hoặc đã giao (SHIPPED)
        if (order.getStatus() == OrderStatus.READY_FOR_PICKUP || order.getStatus() == OrderStatus.SHIPPED) {
            order.setStatus(OrderStatus.COMPLETED);
            if (order.getReturnedDate() == null) {
                order.setReturnedDate(LocalDateTime.now());
            }
            orderRepository.save(order);
        }

        try {
            orderLog.log(order.getId(), "PAYMENT",
                    "Thanh toán VNPay thành công " + formatVnd(payment.getAmount()) + " (mã GD: " + transactionId + ")",
                    Map.of("amount", payment.getAmount(), "method", method.getName(), "transactionId", transactionId));
        } catch (RuntimeException ex) {
            log.warn("Không ghi được nhật ký thanh toán VNPay vào MongoDB cho đơn {}: {}", order.getId(), ex.getMessage());
        }
    }

    private PaymentMethod findOrCreateVNPayMethod() {
        return paymentMethodRepository.findFirstByNameIgnoreCase("VNPay")
                .orElseGet(() -> {
                    PaymentMethod method = new PaymentMethod();
                    method.setName("VNPay");
                    method.setDescription("Cổng thanh toán trực tuyến VNPay");
                    method.setIsActive(true);
                    return paymentMethodRepository.save(method);
                });
    }

    private boolean isMatchingAmount(String vnpAmount, Double totalPrice) {
        if (vnpAmount == null || vnpAmount.isBlank() || totalPrice == null) return true;
        try {
            return Long.parseLong(vnpAmount) == Math.round(totalPrice) * 100L;
        } catch (NumberFormatException e) {
            return false;
        }
    }

    private Long extractOrderId(String txnRef) {
        if (txnRef == null || txnRef.isBlank()) return null;
        try {
            String prefix = txnRef.contains("_") ? txnRef.substring(0, txnRef.indexOf('_')) : txnRef;
            return Long.parseLong(prefix.trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    // Chỉ nhận đường dẫn nội bộ bắt đầu bằng "/" (không cho phép "//..." hay URL ngoài để chống open redirect)
    private String sanitizeReturnPath(String returnPath) {
        if (returnPath == null || returnPath.isBlank()) return null;
        String trimmed = returnPath.trim();
        if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.contains("://")) return null;
        return trimmed;
    }

    private String resolveRedirectBase(String txnRef) {
        String customPath = txnRef != null ? returnPaths.remove(txnRef) : null;
        if (customPath == null) return frontendReturnUrl;
        int schemeEnd = frontendReturnUrl.indexOf("://");
        int pathStart = schemeEnd >= 0 ? frontendReturnUrl.indexOf('/', schemeEnd + 3) : -1;
        String origin = pathStart >= 0 ? frontendReturnUrl.substring(0, pathStart) : frontendReturnUrl;
        return origin + customPath;
    }

    private String formatVnd(double amount) {
        return String.format("%,.0f đ", amount).replace(',', '.');
    }
}
