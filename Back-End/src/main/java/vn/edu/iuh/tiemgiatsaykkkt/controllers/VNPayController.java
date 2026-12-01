package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.OrderResponse;
import vn.edu.iuh.tiemgiatsaykkkt.security.CurrentUser;
import vn.edu.iuh.tiemgiatsaykkkt.services.OrderService;
import vn.edu.iuh.tiemgiatsaykkkt.services.VNPayService;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;

@RestController
@RequestMapping("/api/payment")
@RequiredArgsConstructor
public class VNPayController {

    private final VNPayService vnPayService;
    private final OrderService orderService;
    private final CurrentUser me;

    public record CreateVNPayRequest(
            @NotNull(message = "Mã đơn hàng là bắt buộc") Long orderId,
            String returnPath) {
    }

    // POST /api/payment/create  body: {"orderId": 1, "returnPath": "/employee/don-hang/1"}
    @PostMapping("/create")
    public ResponseEntity<Map<String, String>> create(@Valid @RequestBody CreateVNPayRequest body, HttpServletRequest request) {
        OrderResponse order = orderService.findById(body.orderId());
        if (order != null) {
            me.checkCustomer(order.getCustomerId());
        }
        String paymentUrl = vnPayService.createPaymentUrl(body.orderId(), body.returnPath(), request);
        return ResponseEntity.ok(Map.of("paymentUrl", paymentUrl));
    }

    // GET /api/payment/vnpay-return: VNPay chuyển hướng trình duyệt về đây sau khi thanh toán
    @GetMapping("/vnpay-return")
    public ResponseEntity<?> vnpayReturn(@RequestParam Map<String, String> params) {
        VNPayService.VNPayReturnResult result = vnPayService.handleReturn(params);
        if ("json".equalsIgnoreCase(params.get("format"))) {
            return ResponseEntity.status(result.success() ? HttpStatus.OK : HttpStatus.BAD_REQUEST).body(result);
        }
        return ResponseEntity.status(HttpStatus.FOUND)
                .header(HttpHeaders.LOCATION, buildRedirectUrl(result))
                .build();
    }

    private String buildRedirectUrl(VNPayService.VNPayReturnResult result) {
        String base = result.redirectBaseUrl() != null ? result.redirectBaseUrl() : vnPayService.getFrontendReturnUrl();
        return base
                + "?vnpay=" + (result.success() ? "success" : "failed")
                + (result.orderId() != null ? "&orderId=" + result.orderId() : "")
                + "&message=" + URLEncoder.encode(result.message(), StandardCharsets.UTF_8);
    }
}
