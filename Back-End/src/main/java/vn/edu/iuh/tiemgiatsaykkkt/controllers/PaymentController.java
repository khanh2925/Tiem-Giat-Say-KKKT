package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.PaymentRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.PaymentResponse;
import vn.edu.iuh.tiemgiatsaykkkt.services.PaymentService;
import java.util.Optional;
import vn.edu.iuh.tiemgiatsaykkkt.security.CurrentUser;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.OrderResponse;
import vn.edu.iuh.tiemgiatsaykkkt.services.OrderService;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;
    private final OrderService orderService;
    private final CurrentUser me;   // người đang đăng nhập (kiểm dữ liệu của mình)

    // GET /api/payments/order/1 : xem thanh toán của 1 đơn
    @GetMapping("/order/{orderId}")
    public ResponseEntity<PaymentResponse> getByOrder(@PathVariable Long orderId) {
        OrderResponse order = orderService.findById(orderId);
        if (order != null) me.checkCustomer(order.getCustomerId());   // khách chỉ xem thanh toán đơn của mình
        return ResponseEntity.of(Optional.ofNullable(paymentService.findByOrder(orderId)));
    }

    // POST /api/payments  body: {"orderId":1,"paymentMethodId":2,"transactionId":"FT123"}
    @PostMapping
    public ResponseEntity<?> pay(@RequestBody PaymentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(paymentService.pay(request));
    }
}
