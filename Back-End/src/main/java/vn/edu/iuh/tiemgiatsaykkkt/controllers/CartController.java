package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.CartItemRequest;
import vn.edu.iuh.tiemgiatsaykkkt.services.CartService;

@RestController
@RequestMapping("/api/carts")
public class CartController {
    private final CartService service;
    public CartController(CartService service) { this.service = service; }
    @GetMapping("/{customerId}") public ResponseEntity<?> get(@PathVariable Long customerId) { try { return ResponseEntity.ok(service.getOrCreate(customerId)); } catch (IllegalArgumentException e) { return ResponseEntity.notFound().build(); } }
    @PostMapping("/{customerId}/items") public ResponseEntity<?> add(@PathVariable Long customerId, @RequestBody CartItemRequest request) { try { return ResponseEntity.ok(service.addItem(customerId, request)); } catch (IllegalArgumentException e) { return ResponseEntity.badRequest().body(e.getMessage()); } }
    @PutMapping("/{customerId}/items/{detailId}") public ResponseEntity<?> update(@PathVariable Long customerId, @PathVariable Long detailId, @RequestBody CartItemRequest request) { try { var result = service.updateItem(customerId, detailId, request); return result == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(result); } catch (IllegalArgumentException e) { return ResponseEntity.badRequest().body(e.getMessage()); } }
    @DeleteMapping("/{customerId}/items/{detailId}") public ResponseEntity<Void> remove(@PathVariable Long customerId, @PathVariable Long detailId) { return service.removeItem(customerId, detailId) ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build(); }
    @DeleteMapping("/{customerId}/items") public ResponseEntity<Void> clear(@PathVariable Long customerId) { service.clear(customerId); return ResponseEntity.noContent().build(); }
}
