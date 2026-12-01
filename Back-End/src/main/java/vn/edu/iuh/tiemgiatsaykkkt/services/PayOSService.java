package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.payos.PayOS;
import vn.payos.model.v2.paymentRequests.CreatePaymentLinkRequest;
import vn.payos.model.v2.paymentRequests.CreatePaymentLinkResponse;
import vn.payos.model.v2.paymentRequests.PaymentLink;
import vn.payos.model.v2.paymentRequests.PaymentLinkStatus;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class PayOSService {

    private static final long ORDER_CODE_SCALE = 1_000_000L;
    private static final String METHOD_NAME = "PayOS";
    private static final String METHOD_DESC = "Cổng thanh toán VietQR PayOS";

    private final PayOS payOS;
    private final OnlinePaymentSupport support;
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
            OnlinePaymentSupport support,
            @Value("${payos.client-id:}") String clientId,
            @Value("${payos.api-key:}") String apiKey,
            @Value("${payos.checksum-key:}") String checksumKey,
            @Value("${payos.return-url:http://localhost:8080/api/payment/payos-return}") String returnUrl,
            @Value("${payos.cancel-url:http://localhost:8080/api/payment/payos-return?cancel=true}") String cancelUrl,
            @Value("${payos.frontend-return-url:http://localhost:5173/don-cua-toi}") String frontendReturnUrl) {
        this.payOS = payOS;
        this.support = support;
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
        Order order = support.requirePayableOrder(orderId, METHOD_NAME);

        long payOsOrderCode = order.getId() * ORDER_CODE_SCALE + (System.currentTimeMillis() % ORDER_CODE_SCALE);
        String description = "Thanh toan don #" + order.getId();
        if (description.length() > 25) {
            description = description.substring(0, 25);
        }

        CreatePaymentLinkRequest req = CreatePaymentLinkRequest.builder()
                .orderCode(payOsOrderCode)
                .amount(Math.round(order.getTotalPrice()))
                .description(description)
                .returnUrl(returnUrl)
                .cancelUrl(cancelUrl)
                .build();

        try {
            CreatePaymentLinkResponse res = payOS.paymentRequests().create(req);
            pending.put(payOsOrderCode, new PendingPayOS(order.getId(), support.sanitizeReturnPath(returnPath)));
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
        String redirectBase = support.resolveRedirectBase(frontendReturnUrl, info != null ? info.returnPath() : null);

        if (cancelled) {
            return new PayOSReturnResult(false, orderId, "", "CANCELLED", "Bạn đã huỷ giao dịch thanh toán PayOS", redirectBase);
        }
        if (payOsOrderCode == null || orderId == null) {
            return new PayOSReturnResult(false, null, "", "INVALID", "Không xác định được mã đơn hàng", redirectBase);
        }

        PaymentLink link;
        try {
            link = payOS.paymentRequests().get(payOsOrderCode);
        } catch (Exception e) {
            return new PayOSReturnResult(false, orderId, "", "ERROR", "Không xác thực được giao dịch PayOS: " + e.getMessage(), redirectBase);
        }

        PaymentLinkStatus linkStatus = link != null ? link.getStatus() : null;
        String statusText = linkStatus != null ? linkStatus.name() : "";
        String txnId = link != null && !isBlank(link.getId()) ? link.getId() : String.valueOf(payOsOrderCode);
        if (linkStatus != PaymentLinkStatus.PAID) {
            return new PayOSReturnResult(false, orderId, txnId, statusText, "Giao dịch PayOS chưa hoàn tất (" + statusText + ")", redirectBase);
        }

        Order order = support.findOrder(orderId);
        if (order == null) {
            return new PayOSReturnResult(false, orderId, txnId, "NOT_FOUND", "Không tìm thấy đơn hàng #" + orderId, redirectBase);
        }
        if (link.getAmountPaid() != null && link.getAmountPaid() < Math.round(order.getTotalPrice())) {
            return new PayOSReturnResult(false, orderId, txnId, "UNDERPAID", "Số tiền thanh toán PayOS không khớp với đơn hàng", redirectBase);
        }

        support.recordSuccessfulPayment(order, METHOD_NAME, METHOD_DESC, txnId);
        return new PayOSReturnResult(true, orderId, txnId, "PAID",
                "Thanh toán PayOS thành công cho đơn #" + orderId, redirectBase);
    }

    private boolean isBlank(String s) {
        return s == null || s.isBlank();
    }
}
