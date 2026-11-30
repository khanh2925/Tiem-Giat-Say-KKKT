package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.LoginRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.RegisterRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.AccountResponse;
import vn.edu.iuh.tiemgiatsaykkkt.security.CurrentUser;
import vn.edu.iuh.tiemgiatsaykkkt.services.AccountService;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AccountService service;
    private final SecurityContextRepository contextRepository;

    // GET /api/auth: kiểm tra nhóm API xác thực đang hoạt động
    @GetMapping
    public ResponseEntity<?> status() {
        return ResponseEntity.ok(Map.of(
                "message", "Auth API is running",
                "registerEndpoint", "/api/auth/register"
        ));
    }

    // POST /api/auth/login {username, password} -> thông tin tài khoản + roleName (ADMIN/STAFF/SHIPPER/CUSTOMER)
    // Đúng mật khẩu thì lưu người dùng vào phiên mới (cookie JSESSIONID); các API sau dựa vào phiên này để phân quyền
    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request, HttpServletRequest req, HttpServletResponse res) {
        AccountResponse user;
        try { user = service.login(request); }
        catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", e.getMessage()));
        }

        HttpSession old = req.getSession(false);
        if (old != null) old.invalidate();                  // bỏ phiên cũ, cấp phiên mới (chống chiếm phiên)
        SecurityContext ctx = SecurityContextHolder.createEmptyContext();
        ctx.setAuthentication(CurrentUser.token(user.getId(), user.getRoleName()));
        SecurityContextHolder.setContext(ctx);
        contextRepository.saveContext(ctx, req, res);
        return ResponseEntity.ok(user);
    }

    // POST /api/auth/logout: xóa phiên
    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest req) {
        HttpSession session = req.getSession(false);
        if (session != null) session.invalidate();
        SecurityContextHolder.clearContext();
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.register(request));
    }
}
