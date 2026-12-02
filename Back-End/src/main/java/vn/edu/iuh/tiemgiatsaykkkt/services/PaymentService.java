package vn.edu.iuh.tiemgiatsaykkkt.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.PaymentRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.PaymentResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Payment;
import vn.edu.iuh.tiemgiatsaykkkt.entities.PaymentMethod;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.PaymentStatus;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.DeliveryAssignmentRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.OrderRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PaymentMethodRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PaymentRepository;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class PaymentService {

    private final vn.edu.iuh.tiemgiatsaykkkt.orderlog.OrderLogService orderLog;   // nhật ký đơn (MongoDB)

    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final PaymentMethodRepository paymentMethodRepository;
    private final DeliveryAssignmentRepository deliveryAssignmentRepository;

    @Transactional(readOnly = true)
    public PaymentResponse findByOrder(Long orderId) {
        Payment payment = paymentRepository.findByOrderId(orderId);
        if (payment == null) {
            return null;
        }
        return toResponse(payment);
    }

    // Thu tiền tại quầy, một lần khi khách nhận lại đồ (R9): lúc Chờ trả (khách tới lấy) hoặc Đã giao mà chưa thu.
    // Đang giao thì shipper thu tiền khi trả đồ.
    @Transactional
    public PaymentResponse pay(PaymentRequest request) {
        Order order = orderRepository.findById(request.getOrderId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy đơn hàng id = " + request.getOrderId()));
        if (paymentRepository.findByOrderId(order.getId()) != null) {
            throw new IllegalArgumentException("Đơn hàng " + order.getId() + " đã thanh toán rồi");
        }
        if (order.getStatus() != OrderStatus.READY_FOR_PICKUP
                && order.getStatus() != OrderStatus.SHIPPED
                && order.getStatus() != OrderStatus.FAILED) {
            throw new IllegalArgumentException(order.getStatus() == OrderStatus.DELIVERING
                    ? "Đơn đang được shipper giao, shipper sẽ thu tiền khi trả đồ"
                    : "Chỉ thu tiền khi khách nhận lại đồ (đơn đã giặt xong hoặc đã giao)");
        }

        PaymentMethod method = paymentMethodRepository.findById(request.getPaymentMethodId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy phương thức thanh toán id = " + request.getPaymentMethodId()));
        if (!method.getIsActive()) {
            throw new IllegalArgumentException("Phương thức " + method.getName() + " đang tạm ngưng");
        }
        String methodName = method.getName() != null ? method.getName().trim() : "";
        if ("PayOS".equalsIgnoreCase(methodName) || "VNPay".equalsIgnoreCase(methodName)) {
            throw new IllegalArgumentException("Thanh toán " + method.getName() + " chỉ được ghi nhận qua cổng thanh toán");
        }
        String txId = request.getTransactionId() != null ? request.getTransactionId().trim() : null;
        if (!"Tiền mặt".equalsIgnoreCase(methodName) && (txId == null || txId.isEmpty())) {
            throw new IllegalArgumentException("Nhập mã giao dịch");
        }

        // Đơn hẹn giao tận nhà mà khách tới quầy lấy (hoặc giao hụt): thôi giao, đóng lượt shipper giao, trừ phí chiều giao rồi mới thu
        if ((order.getStatus() == OrderStatus.READY_FOR_PICKUP || order.getStatus() == OrderStatus.FAILED) && order.homeDelivery()) {
            orderLog.logClosedTrips(order.getId(), deliveryAssignmentRepository.closeOpen(order.getId(), "RETURN"), "khách đã tới quầy nhận đồ");
            double leg = order.dropLeg(false);
            orderLog.log(order.getId(), "FEE", "Khách tới quầy lấy đồ, bỏ phí chiều giao " + String.format("%,.0f", leg).replace(',', '.') + " đ",
                    java.util.Map.of("amount", leg));
        }

        Payment payment = new Payment();
        payment.setOrder(order);
        payment.setPaymentMethod(method);
        payment.setAmount(order.getTotalPrice());   // thanh toán đúng tổng tiền đơn
        payment.setTransactionId(txId != null && !txId.isEmpty() ? txId : null);
        payment.setPaymentDate(LocalDateTime.now());
        payment.setStatus(PaymentStatus.SUCCESS);
        payment = paymentRepository.save(payment);
        orderLog.log(order.getId(), "PAYMENT", "Thu " + String.format("%,.0f", payment.getAmount()).replace(',', '.') + " đ – " + method.getName() + ", đơn hoàn tất",
                java.util.Map.of("amount", payment.getAmount(), "method", method.getName()));

        // Thu tiền xong là khách đã nhận đồ -> hoàn tất đơn
        order.setStatus(OrderStatus.COMPLETED);
        if (order.getReturnedDate() == null) {
            order.setReturnedDate(LocalDateTime.now());
        }
        orderRepository.save(order);
        return toResponse(payment);
    }

    private PaymentResponse toResponse(Payment p) {
        PaymentResponse r = new PaymentResponse();
        r.setId(p.getId());
        r.setOrderId(p.getOrder().getId());
        r.setAmount(p.getAmount());
        r.setPaymentMethodName(p.getPaymentMethod() != null ? p.getPaymentMethod().getName() : null);
        r.setTransactionId(p.getTransactionId());
        r.setPaymentDate(p.getPaymentDate());
        r.setStatus(p.getStatus());
        return r;
    }
}
