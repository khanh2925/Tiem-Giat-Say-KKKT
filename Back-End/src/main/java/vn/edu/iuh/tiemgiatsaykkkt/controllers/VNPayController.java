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
import vn.edu.iuh.tiemgiatsaykkkt.services.PayOSService;
import vn.edu.iuh.tiemgiatsaykkkt.services.VNPayService;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;

@RestController
@RequestMapping("/api/payment")
@RequiredArgsConstructor
public class VNPayController {

    private final VNPayService vnPayService;
    private final PayOSService payOSService;
    private final OrderService orderService;
    private final CurrentUser me;

    public record CreatePaymentRequest(
            @NotNull(message = "Mã đơn hàng là bắt buộc") Long orderId,
            String returnPath,
            String method) {
    }

    // POST /api/payment/create  body: {"orderId": 1, "returnPath": "/employee/don-hang/1"}
    @PostMapping("/create")
    public ResponseEntity<Map<String, String>> create(@Valid @RequestBody CreatePaymentRequest body, HttpServletRequest request) {
        checkOrderAccess(body.orderId());
        String paymentUrl = vnPayService.createPaymentUrl(body.orderId(), body.returnPath(), request);
        return ResponseEntity.ok(Map.of("paymentUrl", paymentUrl));
    }

    // POST /api/payment/payos/create  body: {"orderId": 1, "returnPath": "/don-cua-toi"}
    @PostMapping("/payos/create")
    public ResponseEntity<Map<String, String>> createPayOS(@Valid @RequestBody CreatePaymentRequest body) {
        checkOrderAccess(body.orderId());
        String paymentUrl = payOSService.createPaymentUrl(body.orderId(), body.returnPath());
        return ResponseEntity.ok(Map.of("paymentUrl", paymentUrl));
    }

    // POST /api/payment/checkout  body: {"orderId": 1, "method": "PAYOS"|"VNPAY", "returnPath": "..."}
    @PostMapping("/checkout")
    public ResponseEntity<Map<String, String>> checkout(@Valid @RequestBody CreatePaymentRequest body, HttpServletRequest request) {
        checkOrderAccess(body.orderId());
        String m = body.method() == null ? "" : body.method().trim().toUpperCase();
        String paymentUrl = (m.contains("PAYOS"))
                ? payOSService.createPaymentUrl(body.orderId(), body.returnPath())
                : vnPayService.createPaymentUrl(body.orderId(), body.returnPath(), request);
        return ResponseEntity.ok(Map.of("paymentUrl", paymentUrl));
    }

    // GET /api/payment/vnpay-return: VNPay chuyển hướng trình duyệt về đây sau khi thanh toán
    @GetMapping("/vnpay-return")
    public ResponseEntity<?> vnpayReturn(@RequestParam Map<String, String> params) {
        VNPayService.VNPayReturnResult result = vnPayService.handleReturn(params);
        if ("json".equalsIgnoreCase(params.get("format"))) {
            return ResponseEntity.status(result.success() ? HttpStatus.OK : HttpStatus.BAD_REQUEST).body(result);
        }
        String base = result.redirectBaseUrl() != null ? result.redirectBaseUrl() : vnPayService.getFrontendReturnUrl();
        return ResponseEntity.status(HttpStatus.FOUND)
                .header(HttpHeaders.LOCATION, buildRedirectUrl(base, "vnpay", result.success(), result.orderId(), result.message()))
                .build();
    }

    // GET /api/payment/payos-return: PayOS chuyển hướng trình duyệt về đây sau khi thanh toán / huỷ
    @GetMapping("/payos-return")
    public ResponseEntity<?> payosReturn(
            @RequestParam(required = false) Long orderCode,
            @RequestParam(required = false) String cancel,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String format) {
        boolean cancelled = "true".equalsIgnoreCase(cancel) || "CANCELLED".equalsIgnoreCase(status);
        PayOSService.PayOSReturnResult result = payOSService.handleReturn(orderCode, cancelled);
        if ("json".equalsIgnoreCase(format)) {
            return ResponseEntity.status(result.success() ? HttpStatus.OK : HttpStatus.BAD_REQUEST).body(result);
        }
        String base = result.redirectBaseUrl() != null ? result.redirectBaseUrl() : payOSService.getFrontendReturnUrl();
        return ResponseEntity.status(HttpStatus.FOUND)
                .header(HttpHeaders.LOCATION, buildRedirectUrl(base, "payos", result.success(), result.orderId(), result.message()))
                .build();
    }

    private void checkOrderAccess(Long orderId) {
        OrderResponse order = orderService.findById(orderId);
        if (order != null) {
            me.checkCustomer(order.getCustomerId());
        }
    }

    private String buildRedirectUrl(String base, String gatewayParam, boolean success, Long orderId, String message) {
        return base
                + "?" + gatewayParam + "=" + (success ? "success" : "failed")
                + (orderId != null ? "&orderId=" + orderId : "")
                + "&message=" + URLEncoder.encode(message, StandardCharsets.UTF_8);
    }
}
