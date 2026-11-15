package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.CartItemRequest;
import vn.edu.iuh.tiemgiatsaykkkt.services.CartService;
import java.util.Optional;
import vn.edu.iuh.tiemgiatsaykkkt.security.CurrentUser;

@RestController
@RequestMapping("/api/carts")
@RequiredArgsConstructor
public class CartController {
    private final CartService service;
    private final CurrentUser me;   // người đang đăng nhập (kiểm dữ liệu của mình)
    @GetMapping("/{customerId}") public ResponseEntity<?> get(@PathVariable Long customerId) { me.checkCustomer(customerId); try { return ResponseEntity.ok(service.getOrCreate(customerId)); } catch (IllegalArgumentException e) { return ResponseEntity.notFound().build(); } }
    @PostMapping("/{customerId}/items") public ResponseEntity<?> add(@PathVariable Long customerId, @RequestBody CartItemRequest request) { me.checkCustomer(customerId); return ResponseEntity.ok(service.addItem(customerId, request)); }
    @PutMapping("/{customerId}/items/{detailId}") public ResponseEntity<?> update(@PathVariable Long customerId, @PathVariable Long detailId, @RequestBody CartItemRequest request) { me.checkCustomer(customerId); return ResponseEntity.of(Optional.ofNullable(service.updateItem(customerId, detailId, request))); }
    @DeleteMapping("/{customerId}/items/{detailId}") public ResponseEntity<Void> remove(@PathVariable Long customerId, @PathVariable Long detailId) { me.checkCustomer(customerId); return service.removeItem(customerId, detailId) ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build(); }
    @DeleteMapping("/{customerId}/items") public ResponseEntity<Void> clear(@PathVariable Long customerId) { me.checkCustomer(customerId); service.clear(customerId); return ResponseEntity.noContent().build(); }
}
