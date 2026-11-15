package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.ProfileUpdateRequest;
import vn.edu.iuh.tiemgiatsaykkkt.services.AccountService;
import java.util.Optional;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class ProfileController {
    private final AccountService service;

    // GET /api/users: lấy danh sách tất cả tài khoản
    @GetMapping
    public ResponseEntity<?> getAll() {
        return ResponseEntity.ok(service.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> get(@PathVariable Long id) { return ResponseEntity.of(Optional.ofNullable(service.findById(id))); }

    @PutMapping("/{id}/profile")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody ProfileUpdateRequest request) {
        return ResponseEntity.of(Optional.ofNullable(service.updateProfile(id, request)));
    }
}
