package vn.edu.iuh.tiemgiatsaykkkt.services;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.payments.VNPayUtil;

import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class VNPayService {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter VNP_DATE_FMT = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");
    private static final String VNP_VERSION = "2.1.0";
    private static final String VNP_COMMAND = "pay";
    private static final String VNP_CURRENCY = "VND";
    private static final String SUCCESS_CODE = "00";
    private static final String METHOD_NAME = "VNPay";
    private static final String METHOD_DESC = "Cổng thanh toán trực tuyến VNPay";

    private final OnlinePaymentSupport support;
    private final String tmnCode;
    private final String hashSecret;
    private final String payUrl;
    private final String returnUrl;
    private final String frontendReturnUrl;
    private final Map<String, String> returnPaths = new ConcurrentHashMap<>();

    public VNPayService(
            OnlinePaymentSupport support,
            @Value("${vnpay.tmn-code}") String tmnCode,
            @Value("${vnpay.hash-secret}") String hashSecret,
            @Value("${vnpay.pay-url}") String payUrl,
            @Value("${vnpay.return-url}") String returnUrl,
            @Value("${vnpay.frontend-return-url:http://localhost:5173/don-cua-toi}") String frontendReturnUrl) {
        this.support = support;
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
        Order order = support.requirePayableOrder(orderId, METHOD_NAME);

        Map<String, String> vnpParams = buildVnpParams(order, VNPayUtil.getClientIp(request));
        String safePath = support.sanitizeReturnPath(returnPath);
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
        String customPath = txnRef != null ? returnPaths.remove(txnRef) : null;
        String redirectBase = support.resolveRedirectBase(frontendReturnUrl, customPath);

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

        Order order = support.findOrder(orderId);
        if (order == null) {
            return new VNPayReturnResult(false, orderId, transactionNo, "01", "Không tìm thấy đơn hàng #" + orderId, redirectBase);
        }
        if (!isMatchingAmount(params.get("vnp_Amount"), order.getTotalPrice())) {
            return new VNPayReturnResult(false, orderId, transactionNo, "04", "Số tiền thanh toán không khớp với đơn hàng", redirectBase);
        }

        String txnId = transactionNo.isBlank() ? txnRef : transactionNo;
        support.recordSuccessfulPayment(order, METHOD_NAME, METHOD_DESC, txnId);

        return new VNPayReturnResult(true, orderId, transactionNo, SUCCESS_CODE,
                "Thanh toán VNPay thành công cho đơn #" + orderId, redirectBase);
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
}
