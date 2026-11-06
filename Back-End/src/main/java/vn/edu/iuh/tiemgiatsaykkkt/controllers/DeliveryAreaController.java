package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliveryArea;
import vn.edu.iuh.tiemgiatsaykkkt.services.DeliveryAreaService;

import java.util.List;

@RestController
@RequestMapping("/api/delivery-areas")
public class DeliveryAreaController {

    private final DeliveryAreaService service;

    public DeliveryAreaController(DeliveryAreaService service) {
        this.service = service;
    }

    // GET /api/delivery-areas                  : tất cả khu vực
    // GET /api/delivery-areas?activeOnly=true  : chỉ lấy khu vực đang phục vụ (cho màn đặt hàng)
    @GetMapping
    public List<DeliveryArea> getAll(@RequestParam(required = false, defaultValue = "false") boolean activeOnly) {
        if (activeOnly) {
            return service.findActiveAreas();
        }
        return service.findAll();
    }

    // GET /api/delivery-areas/1 : xem chi tiết 1 khu vực
    @GetMapping("/{id}")
    public ResponseEntity<DeliveryArea> getById(@PathVariable Long id) {
        DeliveryArea area = service.findById(id);
        if (area == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(area);
    }

    // POST /api/delivery-areas  body: {"name":"Hạnh Thông","feePerTurn":10000,"isActive":true}
    @PostMapping
    public ResponseEntity<?> create(@RequestBody DeliveryArea area) {
        try {
            DeliveryArea saved = service.save(area);
            return ResponseEntity.status(HttpStatus.CREATED).body(saved);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // PUT /api/delivery-areas/1  body: {"name":"Hạnh Thông","feePerTurn":12000,"isActive":true}
    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody DeliveryArea area) {
        try {
            DeliveryArea updated = service.update(id, area);
            if (updated == null) {
                return ResponseEntity.notFound().build();
            }
            return ResponseEntity.ok(updated);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // PUT /api/delivery-areas/1/toggle-active : chuyển đổi nhanh trạng thái phục vụ / tạm ngưng
    @PutMapping("/{id}/toggle-active")
    public ResponseEntity<DeliveryArea> toggleActive(@PathVariable Long id) {
        DeliveryArea updated = service.toggleActive(id);
        if (updated == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(updated);
    }

    // DELETE /api/delivery-areas/1 : xoá khu vực (nếu chưa có đơn dùng)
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
