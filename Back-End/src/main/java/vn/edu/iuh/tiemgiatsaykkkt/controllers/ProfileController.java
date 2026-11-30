package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.ProfileUpdateRequest;
import vn.edu.iuh.tiemgiatsaykkkt.services.AccountService;
import java.util.Optional;
import vn.edu.iuh.tiemgiatsaykkkt.security.CurrentUser;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class ProfileController {
    private final AccountService service;
    private final CurrentUser me;   // người đang đăng nhập (kiểm dữ liệu của mình)

    // GET /api/users: lấy danh sách tất cả tài khoản
    @GetMapping
    public ResponseEntity<?> getAll() {
        return ResponseEntity.ok(service.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> get(@PathVariable Long id) { me.checkSelf(id); return ResponseEntity.of(Optional.ofNullable(service.findById(id))); }

    @PutMapping("/{id}/profile")
    public ResponseEntity<?> update(@PathVariable Long id, @Valid @RequestBody ProfileUpdateRequest request) {
        me.checkSelf(id);
        // Tự đổi mật khẩu của mình thì phải đúng mật khẩu hiện tại; quản lý đặt lại cho người khác thì không cần
        boolean self = id.equals(me.id());
        return ResponseEntity.of(Optional.ofNullable(service.updateProfile(id, request, self)));
    }
}
