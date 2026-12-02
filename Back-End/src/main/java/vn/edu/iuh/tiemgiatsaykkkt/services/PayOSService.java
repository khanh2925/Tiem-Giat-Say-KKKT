package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Payment;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.PaymentStatus;
import vn.edu.iuh.tiemgiatsaykkkt.services.OnlinePaymentSupport.GatewayReturnResult;
import vn.payos.PayOS;
import vn.payos.model.v2.paymentRequests.CreatePaymentLinkRequest;
import vn.payos.model.v2.paymentRequests.CreatePaymentLinkResponse;
import vn.payos.model.v2.paymentRequests.PaymentLink;
import vn.payos.model.v2.paymentRequests.PaymentLinkStatus;

import java.util.Map;
import java.util.Objects;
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
    private final Map<Long, Long> activeOrderLinks = new ConcurrentHashMap<>();

    private record PendingPayOS(Long orderId, String returnPath, boolean atCounter) {
    }

    public enum DeliveryAction { CREATE, CHECK, CANCEL }

    public record DeliveryCheckout(boolean paid, boolean pending, String paymentUrl, String qrCode, String warning) {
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
        return createPaymentUrl(orderId, returnPath, false);
    }

    @Transactional(readOnly = true)
    public String createPaymentUrl(Long orderId, String returnPath, boolean atCounter) {
        requireConfiguration();
        Order order = support.requirePayableOrder(orderId, METHOD_NAME);
        // T8: Nếu đơn đã có link PayOS đang mở thì huỷ link cũ trước khi tạo link mới (tránh 1 đơn nhiều link sống cùng lúc)
        Long previousCode = activeOrderLinks.remove(orderId);
        if (previousCode != null) {
            pending.remove(previousCode);
            try {
                payOS.paymentRequests().cancel(previousCode);
            } catch (Exception ignored) {
                // Link cũ có thể đã hết hạn hoặc đã huỷ trước đó
            }
        }
        long code = nextCode(order);
        long amount = Math.round(atCounter ? support.previewCounterPayAmount(order) : order.getTotalPrice());
        CreatePaymentLinkResponse res = createLink(order, code, amount);
        pending.put(code, new PendingPayOS(orderId, support.sanitizeReturnPath(returnPath), atCounter));
        activeOrderLinks.put(orderId, code);
        return res.getCheckoutUrl();
    }

    // DeliveryAssignmentService keeps the order locked while creating, checking or canceling the link.
    DeliveryCheckout deliveryCheckout(Order order, Payment payment, DeliveryAction action) {
        boolean alreadyPaid = order.isPaidInFull(order.getPayment()) || order.isPaidInFull(payment);
        String warning = null;
        if (order.getDeliveryPayosUrl() != null) {
            warning = syncDeliveryCheckout(order, payment, action == DeliveryAction.CANCEL || alreadyPaid);
        }
        boolean paid = order.isPaidInFull(order.getPayment()) || order.isPaidInFull(payment);
        if (!paid && order.getDeliveryPayosUrl() == null && action == DeliveryAction.CREATE) {
            if (payment != null && payment.getStatus() == PaymentStatus.SUCCESS) {
                throw new IllegalArgumentException("Số tiền đã thu không khớp với đơn hàng. Hãy báo quản lý kiểm tra.");
            }
            // T9: Kiểm tra phương thức PayOS có đang bật không trước khi shipper tạo mã
            support.requireGatewayActive(OnlinePaymentSupport.PAYOS_METHOD_ID, METHOD_NAME);
            requireConfiguration();
            if (order.getTotalPrice() == null || Math.round(order.getTotalPrice()) <= 0) {
                throw new IllegalArgumentException("Số tiền thanh toán PayOS phải lớn hơn 0");
            }
            long code = nextCode(order);
            CreatePaymentLinkResponse link = createLink(order, code);
            if (link == null || isBlank(link.getCheckoutUrl())) {
                throw new IllegalStateException("PayOS chưa trả về link thanh toán");
            }
            order.setDeliveryPayosCode(code);
            order.setDeliveryPayosUrl(link.getCheckoutUrl());
            order.setDeliveryPayosQr(link.getQrCode());
        }
        return new DeliveryCheckout(paid, order.getDeliveryPayosUrl() != null,
                paid ? null : order.getDeliveryPayosUrl(), paid ? null : order.getDeliveryPayosQr(), warning);
    }

    private String syncDeliveryCheckout(Order order, Payment payment, boolean cancel) {
        Long code = order.getDeliveryPayosCode();
        PaymentLink link = getDeliveryLink(code);
        if (cancel && link.getStatus() == PaymentLinkStatus.PENDING && Objects.equals(link.getAmountPaid(), 0L)) {
            try {
                link = payOS.paymentRequests().cancel(code);
            } catch (Exception e) {
                throw new IllegalStateException("Chưa hủy được mã PayOS. Kiểm tra lại trạng thái thanh toán.", e);
            }
            requireMatchingLink(code, link);
        }
        String warning = null;
        if (link.getStatus() == PaymentLinkStatus.PAID) {
            if (order.getTotalPrice() == null || !Objects.equals(link.getAmountPaid(), Math.round(order.getTotalPrice()))) {
                throw new IllegalStateException("Số tiền PayOS đã nhận không khớp với đơn hàng");
            }
            String txnId = isBlank(link.getId()) ? String.valueOf(code) : link.getId();
            Payment existing = order.getPayment() != null ? order.getPayment() : payment;
            if (!order.isPaidInFull(existing)) {
                support.recordDeliveryPayosPayment(order, existing, METHOD_NAME, METHOD_DESC, txnId);
            } else if (!Objects.equals(txnId, existing.getTransactionId())) {
                support.logDuplicatePaymentWarning(order, METHOD_NAME, txnId);
                warning = "Khách trả 2 lần, báo tiệm kiểm tra hoàn tiền cho khách";
            }
            order.setDeliveryPayosUrl(null);
            order.setDeliveryPayosQr(null);
        } else if ((link.getStatus() == PaymentLinkStatus.CANCELLED || link.getStatus() == PaymentLinkStatus.EXPIRED)
                && Objects.equals(link.getAmountPaid(), 0L)) {
            order.setDeliveryPayosCode(null);
            order.setDeliveryPayosUrl(null);
            order.setDeliveryPayosQr(null);
        } else if (cancel) {
            throw new IllegalArgumentException("Giao dịch PayOS đang xử lý hoặc đã nhận một phần tiền. Hãy kiểm tra lại trước khi thu tiền mặt.");
        }
        return warning;
    }

    private PaymentLink getDeliveryLink(Long code) {
        PaymentLink link;
        try {
            link = payOS.paymentRequests().get(code);
        } catch (Exception e) {
            throw new IllegalStateException("Chưa kiểm tra được giao dịch PayOS. Vui lòng thử lại.", e);
        }
        requireMatchingLink(code, link);
        return link;
    }

    private void requireMatchingLink(Long code, PaymentLink link) {
        if (link == null || code == null || !code.equals(link.getOrderCode())) {
            throw new IllegalStateException("Không xác định được giao dịch PayOS của đơn hàng");
        }
    }

    private void requireConfiguration() {
        if (isBlank(clientId) || isBlank(apiKey) || isBlank(checksumKey)) {
            throw new IllegalStateException("Chưa cấu hình PAYOS_CLIENT_ID, PAYOS_API_KEY và PAYOS_CHECKSUM_KEY trong Back-End/.env");
        }
    }

    private long nextCode(Order order) {
        return order.getId() * ORDER_CODE_SCALE + (System.currentTimeMillis() % ORDER_CODE_SCALE);
    }

    private CreatePaymentLinkResponse createLink(Order order, long payOsOrderCode) {
        return createLink(order, payOsOrderCode, Math.round(order.getTotalPrice()));
    }

    private CreatePaymentLinkResponse createLink(Order order, long payOsOrderCode, long amount) {
        String description = "Thanh toan don #" + order.getId();
        if (description.length() > 25) {
            description = description.substring(0, 25);
        }

        CreatePaymentLinkRequest req = CreatePaymentLinkRequest.builder()
                .orderCode(payOsOrderCode)
                .amount(amount)
                .description(description)
                .returnUrl(returnUrl)
                .cancelUrl(cancelUrl)
                .build();

        try {
            return payOS.paymentRequests().create(req);
        } catch (Exception e) {
            throw new IllegalStateException("Không tạo được link thanh toán PayOS: " + e.getMessage(), e);
        }
    }

    @Transactional
    public GatewayReturnResult handleReturn(Long payOsOrderCode, boolean cancelled) {
        PendingPayOS info = payOsOrderCode != null ? pending.remove(payOsOrderCode) : null;
        Long orderId = info != null
                ? info.orderId()
                : (payOsOrderCode != null && payOsOrderCode >= ORDER_CODE_SCALE ? payOsOrderCode / ORDER_CODE_SCALE : null);
        if (orderId != null && payOsOrderCode != null) {
            activeOrderLinks.remove(orderId, payOsOrderCode);
        }
        String redirectBase = support.resolveRedirectBase(frontendReturnUrl, info != null ? info.returnPath() : null);

        if (info == null && orderId != null) {
            Order delivery = support.findDeliveryPayosOrderForUpdate(orderId, payOsOrderCode);
            if (delivery != null) return handleDeliveryReturn(delivery, cancelled);
        }
        if (cancelled) {
            return GatewayReturnResult.fail(orderId, "", "CANCELLED", "Bạn đã huỷ giao dịch thanh toán PayOS", redirectBase);
        }
        if (payOsOrderCode == null || orderId == null) {
            return GatewayReturnResult.fail(null, "", "INVALID", "Không xác định được mã đơn hàng", redirectBase);
        }

        PaymentLink link;
        try {
            link = payOS.paymentRequests().get(payOsOrderCode);
        } catch (Exception e) {
            return GatewayReturnResult.fail(orderId, "", "ERROR", "Không xác thực được giao dịch PayOS: " + e.getMessage(), redirectBase);
        }

        PaymentLinkStatus linkStatus = link != null ? link.getStatus() : null;
        String statusText = linkStatus != null ? linkStatus.name() : "";
        String txnId = link != null && !isBlank(link.getId()) ? link.getId() : String.valueOf(payOsOrderCode);
        if (linkStatus != PaymentLinkStatus.PAID) {
            return GatewayReturnResult.fail(orderId, txnId, statusText, "Giao dịch PayOS chưa hoàn tất (" + statusText + ")", redirectBase);
        }

        Order order = support.findOrder(orderId);
        if (order == null) {
            return GatewayReturnResult.fail(orderId, txnId, "NOT_FOUND", "Không tìm thấy đơn hàng #" + orderId, redirectBase);
        }
        boolean isCounterDrop = info != null && info.atCounter();
        long expectedAmount = Math.round(isCounterDrop ? support.previewCounterPayAmount(order) : order.getTotalPrice());
        if (link.getAmountPaid() != null && link.getAmountPaid() < expectedAmount) {
            return GatewayReturnResult.fail(orderId, txnId, "UNDERPAID", "Số tiền thanh toán PayOS không khớp với đơn hàng", redirectBase);
        }
        if (isCounterDrop) {
            support.dropHomeDeliveryForCounterPickup(order);
        }

        if (!support.recordSuccessfulPayment(order, METHOD_NAME, METHOD_DESC, txnId)) {
            return GatewayReturnResult.fail(orderId, txnId, "ALREADY_PAID",
                    "Đơn đã được thanh toán trước đó, liên hệ tiệm để hoàn tiền", redirectBase);
        }
        return GatewayReturnResult.ok(orderId, txnId, "PAID", "Thanh toán PayOS thành công cho đơn #" + orderId, redirectBase);
    }

    private GatewayReturnResult handleDeliveryReturn(Order order, boolean cancelled) {
        String redirect = support.resolveRedirectBase(frontendReturnUrl, "/ket-qua-thanh-toan");
        String code = order.getDeliveryPayosCode().toString();
        if (order.getStatus() == OrderStatus.DELIVERING && !cancelled) {
            DeliveryCheckout checkout = deliveryCheckout(order, order.getPayment(), DeliveryAction.CHECK);
            if (checkout.paid()) {
                return GatewayReturnResult.ok(order.getId(), code, "PAID", "Thanh toán PayOS thành công", redirect);
            }
        }
        return GatewayReturnResult.fail(order.getId(), code, "UNPAID", "Hãy kiểm tra thanh toán trên màn giao hàng", redirect);
    }

    private boolean isBlank(String s) {
        return s == null || s.isBlank();
    }
}
