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
import vn.edu.iuh.tiemgiatsaykkkt.repositories.DeliveryAssignmentRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.OrderRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PaymentMethodRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PaymentRepository;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;

/**
 * Logic dùng chung cho các cổng thanh toán trực tuyến (PayOS, VNPay):
 * kiểm tra phương thức đang bật, kiểm tra đơn đủ điều kiện, chống trùng thanh toán, và chống open redirect.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class OnlinePaymentSupport {

    public static final Long PAYOS_METHOD_ID = 2L;
    public static final Long VNPAY_METHOD_ID = 3L;

    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentMethodRepository paymentMethodRepository;
    private final DeliveryAssignmentRepository deliveryAssignmentRepository;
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
        return requirePayableOrder(orderId, defaultMethodId(gatewayName), gatewayName);
    }

    public void requireGatewayActive(Long fixedMethodId, String gatewayName) {
        findGatewayMethod(fixedMethodId, gatewayName).ifPresent(m -> {
            if (!Boolean.TRUE.equals(m.getIsActive())) {
                throw new IllegalArgumentException("Phương thức " + m.getName() + " đang tạm ngưng");
            }
        });
    }

    public Order requirePayableOrder(Long orderId, Long fixedMethodId, String gatewayName) {
        // T9: Kiểm tra phương thức thanh toán có đang bật không trước khi tạo link
        requireGatewayActive(fixedMethodId, gatewayName);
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
        // T18: Cho phép cả đơn FAILED (giao hụt, đồ đã giặt xong) thanh toán online
        if (order.getStatus() != OrderStatus.READY_FOR_PICKUP
                && order.getStatus() != OrderStatus.DELIVERING
                && order.getStatus() != OrderStatus.SHIPPED
                && order.getStatus() != OrderStatus.FAILED) {
            throw new IllegalArgumentException("Chỉ thanh toán " + gatewayName + " khi đơn đã giặt xong hoặc đã giao");
        }
        if (order.getTotalPrice() == null || order.getTotalPrice() <= 0) {
            throw new IllegalArgumentException("Số tiền thanh toán phải lớn hơn 0");
        }
        return order;
    }

    // Đơn hẹn giao tận nhà nhưng khách tới quầy lấy và trả PayOS: đóng lượt shipper giao và trừ phí chiều giao (giống PaymentService)
    public void dropHomeDeliveryForCounterPickup(Order order) {
        if ((order.getStatus() == OrderStatus.READY_FOR_PICKUP || order.getStatus() == OrderStatus.FAILED) && order.homeDelivery()) {
            if (deliveryAssignmentRepository != null) {
                orderLog.logClosedTrips(order.getId(),
                        deliveryAssignmentRepository.closeOpen(order.getId(), "RETURN"),
                        "khách đã tới quầy nhận đồ");
            }
            double leg = order.dropLeg(false);
            try {
                String legText = String.format("%,.0f đ", leg).replace(',', '.');
                orderLog.log(order.getId(), "FEE", "Khách tới quầy lấy đồ, bỏ phí chiều giao " + legText,
                        Map.of("amount", leg));
            } catch (RuntimeException ex) {
                log.warn("Không ghi được nhật ký bỏ phí chiều giao cho đơn {}: {}", order.getId(), ex.getMessage());
            }
        }
    }

    public double previewCounterPayAmount(Order order) {
        if ((order.getStatus() == OrderStatus.READY_FOR_PICKUP || order.getStatus() == OrderStatus.FAILED) && order.homeDelivery()) {
            int turns = (Boolean.TRUE.equals(order.getIsPickup()) ? 1 : 0) + 1;
            double leg = order.getShippingFee() / turns;
            return Math.max(0, order.getTotalPrice() - leg);
        }
        return order.getTotalPrice();
    }

    public Order findOrder(Long orderId) {
        return orderRepository.findById(orderId).orElse(null);
    }

    public Order findDeliveryPayosOrderForUpdate(Long orderId, Long code) {
        return orderRepository.findByDeliveryPayosCodeForUpdate(orderId, code).orElse(null);
    }

    // T8: Trả về false nếu đơn đã thanh toán trước đó (đồng thời ghi log cảnh báo để tiệm hoàn tiền)
    public boolean recordSuccessfulPayment(Order order, String methodName, String methodDescription, String transactionId) {
        Payment existing = paymentRepository.findByOrderId(order.getId());
        if (existing != null) {
            // Nếu cùng mã giao dịch (refresh trang return) thì idempotent -> trả true
            if (transactionId != null && transactionId.equals(existing.getTransactionId())) {
                return true;
            }
            try {
                orderLog.log(order.getId(), "PAYMENT_WARNING",
                        "Phát hiện thanh toán " + methodName + " trùng cho đơn đã trả trước đó (mã GD: " + transactionId + "), cần kiểm tra hoàn tiền",
                        Map.of("method", methodName, "transactionId", transactionId != null ? transactionId : ""));
            } catch (RuntimeException ex) {
                log.warn("Không ghi được cảnh báo thanh toán trùng cho đơn {}: {}", order.getId(), ex.getMessage());
            }
            return false;
        }
        recordPayment(order, new Payment(), defaultMethodId(methodName), methodName, methodDescription, transactionId);
        return true;
    }

    public void recordDeliveryPayosPayment(Order order, Payment payment, String methodName, String methodDescription,
                                           String transactionId) {
        Payment deliveryPayment = payment != null ? payment : new Payment();
        recordPayment(order, deliveryPayment, defaultMethodId(methodName), methodName, methodDescription, transactionId);
        order.setPayment(deliveryPayment);
    }

    public void logDuplicatePaymentWarning(Order order, String methodName, String transactionId) {
        try {
            orderLog.log(order.getId(), "PAYMENT_WARNING",
                    "Khách trả 2 lần, cần hoàn tiền (" + methodName + ", mã GD: " + transactionId + ")",
                    Map.of("method", methodName, "transactionId", transactionId != null ? transactionId : ""));
        } catch (RuntimeException ex) {
            log.warn("Không ghi được cảnh báo thanh toán trùng cho đơn {}: {}", order.getId(), ex.getMessage());
        }
    }

    private void recordPayment(Order order, Payment payment, Long fixedMethodId, String methodName, String methodDescription, String transactionId) {
        // T9: Tìm phương thức theo mã cố định trước để đổi tên ở màn Admin không tạo thêm dòng trùng
        PaymentMethod method = findGatewayMethod(fixedMethodId, methodName)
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

        // Đơn giao tận nhà chưa giao (READY_FOR_PICKUP / DELIVERING / FAILED): giữ trạng thái để shipper giao;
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

    private Optional<PaymentMethod> findGatewayMethod(Long fixedId, String fallbackName) {
        Optional<PaymentMethod> byName = paymentMethodRepository.findFirstByNameIgnoreCase(fallbackName);
        if (byName.isPresent()) return byName;
        return fixedId != null ? paymentMethodRepository.findById(fixedId) : Optional.empty();
    }

    private Long defaultMethodId(String gatewayName) {
        if ("PayOS".equalsIgnoreCase(gatewayName)) return PAYOS_METHOD_ID;
        if ("VNPay".equalsIgnoreCase(gatewayName)) return VNPAY_METHOD_ID;
        return null;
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
