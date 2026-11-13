package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.ProfileUpdateRequest;
import vn.edu.iuh.tiemgiatsaykkkt.services.AccountService;

@RestController
@RequestMapping("/api/users")
public class ProfileController {
    private final AccountService service;
    public ProfileController(AccountService service) { this.service = service; }

    // GET /api/users: lấy danh sách tất cả tài khoản
    @GetMapping
    public ResponseEntity<?> getAll() {
        return ResponseEntity.ok(service.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> get(@PathVariable Long id) { var result = service.findById(id); return result == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(result); }

    @PutMapping("/{id}/profile")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody ProfileUpdateRequest request) {
        try {
            var result = service.updateProfile(id, request);
            return result == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(result);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
