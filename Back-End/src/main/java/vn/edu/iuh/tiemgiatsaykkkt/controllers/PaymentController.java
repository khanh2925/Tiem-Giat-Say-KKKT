package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.PaymentRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.PaymentResponse;
import vn.edu.iuh.tiemgiatsaykkkt.services.PaymentService;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    // GET /api/payments/order/1 : xem thanh toán của 1 đơn
    @GetMapping("/order/{orderId}")
    public ResponseEntity<PaymentResponse> getByOrder(@PathVariable Long orderId) {
        PaymentResponse payment = paymentService.findByOrder(orderId);
        if (payment == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(payment);
    }

    // POST /api/payments  body: {"orderId":1,"paymentMethodId":2,"transactionId":"FT123"}
    @PostMapping
    public ResponseEntity<?> pay(@RequestBody PaymentRequest request) {
        try {
            return ResponseEntity.status(HttpStatus.CREATED).body(paymentService.pay(request));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
