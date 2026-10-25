package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.RegisterRequest;
import vn.edu.iuh.tiemgiatsaykkkt.services.AccountService;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AccountService service;
    public AuthController(AccountService service) { this.service = service; }

    // GET /api/auth: kiểm tra nhóm API xác thực đang hoạt động
    @GetMapping
    public ResponseEntity<?> status() {
        return ResponseEntity.ok(Map.of(
                "message", "Auth API is running",
                "registerEndpoint", "/api/auth/register"
        ));
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest request) {
        try { return ResponseEntity.status(HttpStatus.CREATED).body(service.register(request)); }
        catch (IllegalArgumentException e) { return ResponseEntity.badRequest().body(e.getMessage()); }
    }
}
