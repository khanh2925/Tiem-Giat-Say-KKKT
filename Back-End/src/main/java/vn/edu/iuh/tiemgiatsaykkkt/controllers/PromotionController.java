package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.PromotionRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.PromotionResponse;
import vn.edu.iuh.tiemgiatsaykkkt.services.PromotionService;

import java.util.List;

@RestController
@RequestMapping("/api/promotions")
public class PromotionController {

    private final PromotionService service;

    public PromotionController(PromotionService service) {
        this.service = service;
    }

    // GET /api/promotions : xem toàn bộ danh sách khuyến mãi (cho Admin)
    @GetMapping
    public List<PromotionResponse> getAll() {
        return service.findAll();
    }

    // GET /api/promotions/active        : xem các khuyến mãi đang còn hiệu lực hôm nay (cho Khách xem)
    // GET /api/promotions/active?kg=5   : lọc khuyến mãi hợp lệ cho đơn 5kg
    @GetMapping("/active")
    public List<PromotionResponse> getActive(@RequestParam(required = false) Integer kg) {
        return service.findValidPromotionsForKg(kg);
    }

    // GET /api/promotions/1 : xem chi tiết 1 khuyến mãi
    @GetMapping("/{id}")
    public ResponseEntity<PromotionResponse> getById(@PathVariable Long id) {
        PromotionResponse response = service.findById(id);
        if (response == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(response);
    }

    // POST /api/promotions : tạo khuyến mãi mới
    @PostMapping
    public ResponseEntity<?> create(@RequestBody PromotionRequest request) {
        try {
            PromotionResponse created = service.create(request);
            return ResponseEntity.status(HttpStatus.CREATED).body(created);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // PUT /api/promotions/1 : cập nhật khuyến mãi
    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody PromotionRequest request) {
        try {
            PromotionResponse updated = service.update(id, request);
            if (updated == null) {
                return ResponseEntity.notFound().build();
            }
            return ResponseEntity.ok(updated);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // PUT /api/promotions/1/toggle-active : bật / tắt nhanh trạng thái
    @PutMapping("/{id}/toggle-active")
    public ResponseEntity<PromotionResponse> toggleActive(@PathVariable Long id) {
        PromotionResponse updated = service.toggleActive(id);
        if (updated == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(updated);
    }

    // DELETE /api/promotions/1 : xoá khuyến mãi
    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        try {
            service.delete(id);
            return ResponseEntity.noContent().build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
