package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.CartItemRequest;
import vn.edu.iuh.tiemgiatsaykkkt.services.CartService;
import java.util.Optional;

@RestController
@RequestMapping("/api/carts")
@RequiredArgsConstructor
public class CartController {
    private final CartService service;
    @GetMapping("/{customerId}") public ResponseEntity<?> get(@PathVariable Long customerId) { try { return ResponseEntity.ok(service.getOrCreate(customerId)); } catch (IllegalArgumentException e) { return ResponseEntity.notFound().build(); } }
    @PostMapping("/{customerId}/items") public ResponseEntity<?> add(@PathVariable Long customerId, @RequestBody CartItemRequest request) { return ResponseEntity.ok(service.addItem(customerId, request)); }
    @PutMapping("/{customerId}/items/{detailId}") public ResponseEntity<?> update(@PathVariable Long customerId, @PathVariable Long detailId, @RequestBody CartItemRequest request) { return ResponseEntity.of(Optional.ofNullable(service.updateItem(customerId, detailId, request))); }
    @DeleteMapping("/{customerId}/items/{detailId}") public ResponseEntity<Void> remove(@PathVariable Long customerId, @PathVariable Long detailId) { return service.removeItem(customerId, detailId) ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build(); }
    @DeleteMapping("/{customerId}/items") public ResponseEntity<Void> clear(@PathVariable Long customerId) { service.clear(customerId); return ResponseEntity.noContent().build(); }
}
