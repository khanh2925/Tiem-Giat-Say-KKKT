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
import vn.edu.iuh.tiemgiatsaykkkt.services.VNPayService;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;

/**
 * Luồng thanh toán VNPay riêng biệt (tách hoàn toàn khỏi PayOS).
 * Mặc định phương thức VNPay ở trạng thái tạm ngưng (is_active = false) để ẩn trên giao diện.
 */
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

    @PostMapping("/create")
    public ResponseEntity<Map<String, String>> create(@Valid @RequestBody CreateVNPayRequest body, HttpServletRequest request) {
        OrderResponse order = orderService.findById(body.orderId());
        if (order != null) {
            me.checkCustomer(order.getCustomerId());
        }
        String url = vnPayService.createPaymentUrl(body.orderId(), body.returnPath(), request);
        return ResponseEntity.ok(Map.of("paymentUrl", url));
    }

    @GetMapping("/vnpay-return")
    public ResponseEntity<?> vnpayReturn(@RequestParam Map<String, String> params) {
        GatewayReturnResult result = vnPayService.handleReturn(params);
        if ("json".equalsIgnoreCase(params.get("format"))) {
            return ResponseEntity.status(result.success() ? HttpStatus.OK : HttpStatus.BAD_REQUEST).body(result);
        }
        String base = result.redirectBaseUrl() != null ? result.redirectBaseUrl() : vnPayService.getFrontendReturnUrl();
        String location = base
                + "?vnpay=" + (result.success() ? "success" : "failed")
                + (result.orderId() != null ? "&orderId=" + result.orderId() : "")
                + "&message=" + URLEncoder.encode(result.message(), StandardCharsets.UTF_8);
        return ResponseEntity.status(HttpStatus.FOUND).header(HttpHeaders.LOCATION, location).build();
    }
}
