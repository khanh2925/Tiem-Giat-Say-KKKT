package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.PaymentRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.PaymentResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Payment;
import vn.edu.iuh.tiemgiatsaykkkt.entities.PaymentMethod;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.PaymentStatus;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.OrderRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PaymentMethodRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PaymentRepository;

import java.time.LocalDateTime;

@Service
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final PaymentMethodRepository paymentMethodRepository;

    public PaymentService(PaymentRepository paymentRepository,
                          OrderRepository orderRepository,
                          PaymentMethodRepository paymentMethodRepository) {
        this.paymentRepository = paymentRepository;
        this.orderRepository = orderRepository;
        this.paymentMethodRepository = paymentMethodRepository;
    }

    public PaymentResponse findByOrder(Long orderId) {
        Payment payment = paymentRepository.findByOrderId(orderId);
        if (payment == null) {
            return null;
        }
        return toResponse(payment);
    }

    // Khách trả tiền một lần, khi nhận lại đồ (R9): tại quầy lúc Chờ trả, hoặc lúc shipper giao (Đang giao / Đã giao)
    @Transactional
    public PaymentResponse pay(PaymentRequest request) {
        Order order = orderRepository.findById(request.getOrderId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy đơn hàng id = " + request.getOrderId()));
        if (paymentRepository.findByOrderId(order.getId()) != null) {
            throw new IllegalArgumentException("Đơn hàng " + order.getId() + " đã thanh toán rồi");
        }
        if (order.getStatus() != OrderStatus.READY_FOR_PICKUP && order.getStatus() != OrderStatus.DELIVERING
                && order.getStatus() != OrderStatus.SHIPPED) {
            throw new IllegalArgumentException("Chỉ thu tiền khi khách nhận lại đồ (đơn đã giặt xong hoặc đang giao)");
        }

        PaymentMethod method = paymentMethodRepository.findById(request.getPaymentMethodId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy phương thức thanh toán id = " + request.getPaymentMethodId()));
        if (!method.getIsActive()) {
            throw new IllegalArgumentException("Phương thức " + method.getName() + " đang tạm ngưng");
        }

        Payment payment = new Payment();
        payment.setOrder(order);
        payment.setPaymentMethod(method);
        payment.setAmount(order.getTotalPrice());   // thanh toán đúng tổng tiền đơn
        payment.setTransactionId(request.getTransactionId());
        payment.setPaymentDate(LocalDateTime.now());
        payment.setStatus(PaymentStatus.SUCCESS);
        payment = paymentRepository.save(payment);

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
