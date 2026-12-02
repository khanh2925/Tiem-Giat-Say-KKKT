package vn.edu.iuh.tiemgiatsaykkkt.controllers;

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

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;

@RestController
@RequestMapping("/api/payment")
@RequiredArgsConstructor
public class OnlinePaymentController {

    private final PayOSService payOSService;
    private final OrderService orderService;
    private final CurrentUser me;

    public record CreatePaymentRequest(
            @NotNull(message = "Mã đơn hàng là bắt buộc") Long orderId,
            String returnPath,
            String method,
            Boolean atCounter) {
    }

    @PostMapping("/payos/create")
    public ResponseEntity<Map<String, String>> createPayOS(@Valid @RequestBody CreatePaymentRequest body) {
        checkOrderAccess(body.orderId());
        // T32: Chỉ nhân viên quầy/quản lý mới được bật atCounter; khách gọi luôn coi là false
        boolean atCounter = me.isStaff() && Boolean.TRUE.equals(body.atCounter());
        return ResponseEntity.ok(Map.of("paymentUrl",
                payOSService.createPaymentUrl(body.orderId(), body.returnPath(), atCounter)));
    }

    @PostMapping("/checkout")
    public ResponseEntity<Map<String, String>> checkout(@Valid @RequestBody CreatePaymentRequest body) {
        checkOrderAccess(body.orderId());
        if (body.method() != null && !body.method().isBlank() && !body.method().trim().toUpperCase().contains("PAYOS")) {
            throw new IllegalArgumentException("Chỉ hỗ trợ thanh toán trực tuyến qua PayOS");
        }
        boolean atCounter = me.isStaff() && Boolean.TRUE.equals(body.atCounter());
        return ResponseEntity.ok(Map.of("paymentUrl",
                payOSService.createPaymentUrl(body.orderId(), body.returnPath(), atCounter)));
    }

    @GetMapping("/payos-return")
    public ResponseEntity<?> payosReturn(
            @RequestParam(required = false) Long orderCode,
            @RequestParam(required = false) String cancel,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String format) {
        boolean cancelled = "true".equalsIgnoreCase(cancel) || "CANCELLED".equalsIgnoreCase(status);
        GatewayReturnResult result = payOSService.handleReturn(orderCode, cancelled);
        return respondReturn(result, payOSService.getFrontendReturnUrl(), format);
    }

    private void checkOrderAccess(Long orderId) {
        OrderResponse order = orderService.findById(orderId);
        if (order != null) {
            me.checkCustomer(order.getCustomerId());
        }
    }

    private ResponseEntity<?> respondReturn(GatewayReturnResult result, String defaultFrontendUrl, String format) {
        if ("json".equalsIgnoreCase(format)) {
            return ResponseEntity.status(result.success() ? HttpStatus.OK : HttpStatus.BAD_REQUEST).body(result);
        }
        String base = result.redirectBaseUrl() != null ? result.redirectBaseUrl() : defaultFrontendUrl;
        String location = base
                + "?payos=" + (result.success() ? "success" : "failed")
                + (result.orderId() != null ? "&orderId=" + result.orderId() : "")
                + "&message=" + URLEncoder.encode(result.message(), StandardCharsets.UTF_8);
        return ResponseEntity.status(HttpStatus.FOUND).header(HttpHeaders.LOCATION, location).build();
    }
}
