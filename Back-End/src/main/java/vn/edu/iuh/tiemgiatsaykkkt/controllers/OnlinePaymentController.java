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
import vn.edu.iuh.tiemgiatsaykkkt.services.OnlinePaymentSupport.GatewayReturnResult;
import vn.edu.iuh.tiemgiatsaykkkt.services.OrderService;
import vn.edu.iuh.tiemgiatsaykkkt.services.PayOSService;
import vn.edu.iuh.tiemgiatsaykkkt.services.VNPayService;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;

@RestController
@RequestMapping("/api/payment")
@RequiredArgsConstructor
public class OnlinePaymentController {

    private final VNPayService vnPayService;
    private final PayOSService payOSService;
    private final OrderService orderService;
    private final CurrentUser me;

    public record CreatePaymentRequest(
            @NotNull(message = "Mã đơn hàng là bắt buộc") Long orderId,
            String returnPath,
            String method) {
    }

    @PostMapping("/create")
    public ResponseEntity<Map<String, String>> createVNPay(@Valid @RequestBody CreatePaymentRequest body, HttpServletRequest request) {
        checkOrderAccess(body.orderId());
        return ResponseEntity.ok(Map.of("paymentUrl", vnPayService.createPaymentUrl(body.orderId(), body.returnPath(), request)));
    }

    @PostMapping("/payos/create")
    public ResponseEntity<Map<String, String>> createPayOS(@Valid @RequestBody CreatePaymentRequest body) {
        checkOrderAccess(body.orderId());
        return ResponseEntity.ok(Map.of("paymentUrl", payOSService.createPaymentUrl(body.orderId(), body.returnPath())));
    }

    @PostMapping("/checkout")
    public ResponseEntity<Map<String, String>> checkout(@Valid @RequestBody CreatePaymentRequest body, HttpServletRequest request) {
        checkOrderAccess(body.orderId());
        boolean isPayOS = body.method() != null && body.method().trim().toUpperCase().contains("PAYOS");
        String url = isPayOS
                ? payOSService.createPaymentUrl(body.orderId(), body.returnPath())
                : vnPayService.createPaymentUrl(body.orderId(), body.returnPath(), request);
        return ResponseEntity.ok(Map.of("paymentUrl", url));
    }

    @GetMapping("/vnpay-return")
    public ResponseEntity<?> vnpayReturn(@RequestParam Map<String, String> params) {
        GatewayReturnResult result = vnPayService.handleReturn(params);
        return respondReturn("vnpay", result, vnPayService.getFrontendReturnUrl(), params.get("format"));
    }

    @GetMapping("/payos-return")
    public ResponseEntity<?> payosReturn(
            @RequestParam(required = false) Long orderCode,
            @RequestParam(required = false) String cancel,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String format) {
        boolean cancelled = "true".equalsIgnoreCase(cancel) || "CANCELLED".equalsIgnoreCase(status);
        GatewayReturnResult result = payOSService.handleReturn(orderCode, cancelled);
        return respondReturn("payos", result, payOSService.getFrontendReturnUrl(), format);
    }

    private void checkOrderAccess(Long orderId) {
        OrderResponse order = orderService.findById(orderId);
        if (order != null) {
            me.checkCustomer(order.getCustomerId());
        }
    }

    private ResponseEntity<?> respondReturn(String gateway, GatewayReturnResult result, String defaultFrontendUrl, String format) {
        if ("json".equalsIgnoreCase(format)) {
            return ResponseEntity.status(result.success() ? HttpStatus.OK : HttpStatus.BAD_REQUEST).body(result);
        }
        String base = result.redirectBaseUrl() != null ? result.redirectBaseUrl() : defaultFrontendUrl;
        String location = base
                + "?" + gateway + "=" + (result.success() ? "success" : "failed")
                + (result.orderId() != null ? "&orderId=" + result.orderId() : "")
                + "&message=" + URLEncoder.encode(result.message(), StandardCharsets.UTF_8);
        return ResponseEntity.status(HttpStatus.FOUND).header(HttpHeaders.LOCATION, location).build();
    }
}
