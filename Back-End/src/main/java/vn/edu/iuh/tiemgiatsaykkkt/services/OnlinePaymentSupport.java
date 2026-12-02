package vn.edu.iuh.tiemgiatsaykkkt.services;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Payment;
import vn.edu.iuh.tiemgiatsaykkkt.entities.PaymentMethod;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.PaymentStatus;
import vn.edu.iuh.tiemgiatsaykkkt.orderlog.OrderLogService;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.OrderRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PaymentMethodRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PaymentRepository;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * Logic dùng chung cho các cổng thanh toán trực tuyến (VNPay, PayOS):
 * kiểm tra đơn đủ điều kiện, ghi nhận thanh toán + hoàn tất đơn, và chống open redirect.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class OnlinePaymentSupport {

    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentMethodRepository paymentMethodRepository;
    private final OrderLogService orderLog;

    public record GatewayReturnResult(
            boolean success,
            Long orderId,
            String transactionNo,
            String statusCode,
            String message,
            String redirectBaseUrl) {

        public static GatewayReturnResult ok(Long orderId, String txnNo, String statusCode, String message, String redirectBase) {
            return new GatewayReturnResult(true, orderId, txnNo, statusCode, message, redirectBase);
        }

        public static GatewayReturnResult fail(Long orderId, String txnNo, String statusCode, String message, String redirectBase) {
            return new GatewayReturnResult(false, orderId, txnNo, statusCode, message, redirectBase);
        }
    }

    public Order requirePayableOrder(Long orderId, String gatewayName) {
        if (orderId == null) {
            throw new IllegalArgumentException("Mã đơn hàng là bắt buộc");
        }
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng id = " + orderId));
        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new IllegalArgumentException("Đơn hàng đã huỷ, không thể thanh toán");
        }
        if (paymentRepository.findByOrderId(order.getId()) != null) {
            throw new IllegalArgumentException("Đơn hàng " + order.getId() + " đã thanh toán rồi");
        }
        if (order.getStatus() != OrderStatus.READY_FOR_PICKUP
                && order.getStatus() != OrderStatus.DELIVERING
                && order.getStatus() != OrderStatus.SHIPPED) {
            throw new IllegalArgumentException("Chỉ thanh toán " + gatewayName + " khi đơn đã giặt xong hoặc đã giao");
        }
        if (order.getTotalPrice() == null || order.getTotalPrice() <= 0) {
            throw new IllegalArgumentException("Số tiền thanh toán phải lớn hơn 0");
        }
        return order;
    }

    public Order findOrder(Long orderId) {
        return orderRepository.findById(orderId).orElse(null);
    }

    public Order findDeliveryPayosOrderForUpdate(Long orderId, Long code) {
        return orderRepository.findByDeliveryPayosCodeForUpdate(orderId, code).orElse(null);
    }

    public void recordSuccessfulPayment(Order order, String methodName, String methodDescription, String transactionId) {
        if (paymentRepository.findByOrderId(order.getId()) != null) {
            return;
        }
        recordPayment(order, new Payment(), methodName, methodDescription, transactionId);
    }

    public void recordDeliveryPayosPayment(Order order, Payment payment, String methodName, String methodDescription,
                                           String transactionId) {
        Payment deliveryPayment = payment != null ? payment : new Payment();
        recordPayment(order, deliveryPayment, methodName, methodDescription, transactionId);
        order.setPayment(deliveryPayment);
    }

    private void recordPayment(Order order, Payment payment, String methodName, String methodDescription, String transactionId) {
        PaymentMethod method = paymentMethodRepository.findFirstByNameIgnoreCase(methodName)
                .orElseGet(() -> {
                    PaymentMethod created = new PaymentMethod();
                    created.setName(methodName);
                    created.setDescription(methodDescription);
                    created.setIsActive(true);
                    return paymentMethodRepository.save(created);
                });

        payment.setOrder(order);
        payment.setPaymentMethod(method);
        payment.setAmount(order.getTotalPrice());
        payment.setTransactionId(transactionId);
        payment.setPaymentDate(LocalDateTime.now());
        payment.setStatus(PaymentStatus.SUCCESS);
        paymentRepository.save(payment);

        // Đơn giao tận nhà chưa giao (READY_FOR_PICKUP / DELIVERING): chỉ ghi nhận đã trả, giữ trạng thái để shipper giao;
        // khi shipper xác nhận giao thành công, DeliveryAssignmentService (paidBefore) sẽ tự chuyển sang COMPLETED.
        boolean completeNow = order.getStatus() == OrderStatus.SHIPPED
                || (order.getStatus() == OrderStatus.READY_FOR_PICKUP && !order.homeDelivery());
        if (completeNow) {
            order.setStatus(OrderStatus.COMPLETED);
            if (order.getReturnedDate() == null) {
                order.setReturnedDate(LocalDateTime.now());
            }
            orderRepository.save(order);
        }

        try {
            String amountText = String.format("%,.0f đ", payment.getAmount()).replace(',', '.');
            orderLog.log(order.getId(), "PAYMENT",
                    "Thanh toán " + methodName + " thành công " + amountText + " (mã GD: " + transactionId + ")",
                    Map.of("amount", payment.getAmount(), "method", method.getName(), "transactionId", transactionId));
        } catch (RuntimeException ex) {
            log.warn("Không ghi được nhật ký thanh toán {} vào MongoDB cho đơn {}: {}", methodName, order.getId(), ex.getMessage());
        }
    }

    public String sanitizeReturnPath(String returnPath) {
        if (returnPath == null || returnPath.isBlank()) return null;
        String trimmed = returnPath.trim();
        if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.contains("://")) return null;
        return trimmed;
    }

    public String resolveRedirectBase(String defaultFrontendUrl, String customPath) {
        if (customPath == null) return defaultFrontendUrl;
        int schemeEnd = defaultFrontendUrl.indexOf("://");
        int pathStart = schemeEnd >= 0 ? defaultFrontendUrl.indexOf('/', schemeEnd + 3) : -1;
        String origin = pathStart >= 0 ? defaultFrontendUrl.substring(0, pathStart) : defaultFrontendUrl;
        return origin + customPath;
    }
}
