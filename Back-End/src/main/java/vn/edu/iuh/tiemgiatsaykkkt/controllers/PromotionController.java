package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.PromotionRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.PromotionResponse;
import vn.edu.iuh.tiemgiatsaykkkt.services.PromotionService;
import java.util.Optional;

import java.util.List;

@RestController
@RequestMapping("/api/promotions")
@RequiredArgsConstructor
public class PromotionController {

    private final PromotionService service;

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

    // GET /api/promotions/public : khuyến mãi đang chạy và sắp chạy (trang Khuyến mãi của khách, không cần đăng nhập)
    @GetMapping("/public")
    public List<PromotionResponse> getPublic() {
        return service.findCurrentAndUpcoming();
    }

    // GET /api/promotions/1 : xem chi tiết 1 khuyến mãi
    @GetMapping("/{id}")
    public ResponseEntity<PromotionResponse> getById(@PathVariable Long id) {
        return ResponseEntity.of(Optional.ofNullable(service.findById(id)));
    }

    // POST /api/promotions : tạo khuyến mãi mới
    @PostMapping
    public ResponseEntity<?> create(@Valid @RequestBody PromotionRequest request) {
        PromotionResponse created = service.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // PUT /api/promotions/1 : cập nhật khuyến mãi
    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @Valid @RequestBody PromotionRequest request) {
        return ResponseEntity.of(Optional.ofNullable(service.update(id, request)));
    }

    // PUT /api/promotions/1/toggle-active : bật / tắt nhanh trạng thái
    @PutMapping("/{id}/toggle-active")
    public ResponseEntity<PromotionResponse> toggleActive(@PathVariable Long id) {
        return ResponseEntity.of(Optional.ofNullable(service.toggleActive(id)));
    }

    // DELETE /api/promotions/1 : xoá khuyến mãi
    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
