package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.DeliveryAreaRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.DeliveryAreaResponse;
import vn.edu.iuh.tiemgiatsaykkkt.services.DeliveryAreaService;
import java.util.Optional;

import java.util.List;

@RestController
@RequestMapping("/api/delivery-areas")
@RequiredArgsConstructor
public class DeliveryAreaController {

    private final DeliveryAreaService service;

    // GET /api/delivery-areas                  : tất cả khu vực
    // GET /api/delivery-areas?activeOnly=true  : chỉ lấy khu vực đang phục vụ (cho màn đặt hàng)
    @GetMapping
    public List<DeliveryAreaResponse> getAll(@RequestParam(required = false, defaultValue = "false") boolean activeOnly) {
        if (activeOnly) {
            return service.findActiveAreas();
        }
        return service.findAll();
    }

    // GET /api/delivery-areas/1 : xem chi tiết 1 khu vực
    @GetMapping("/{id}")
    public ResponseEntity<DeliveryAreaResponse> getById(@PathVariable Long id) {
        return ResponseEntity.of(Optional.ofNullable(service.findById(id)));
    }

    // POST /api/delivery-areas  body: {"name":"Hạnh Thông","feePerTurn":10000,"isActive":true}
    @PostMapping
    public ResponseEntity<DeliveryAreaResponse> create(@Valid @RequestBody DeliveryAreaRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.save(request));
    }

    // PUT /api/delivery-areas/1  body: {"name":"Hạnh Thông","feePerTurn":12000,"isActive":true}
    @PutMapping("/{id}")
    public ResponseEntity<DeliveryAreaResponse> update(@PathVariable Long id, @Valid @RequestBody DeliveryAreaRequest request) {
        return ResponseEntity.of(Optional.ofNullable(service.update(id, request)));
    }

    // PUT /api/delivery-areas/1/toggle-active : chuyển đổi nhanh trạng thái phục vụ / tạm ngưng
    @PutMapping("/{id}/toggle-active")
    public ResponseEntity<DeliveryAreaResponse> toggleActive(@PathVariable Long id) {
        return ResponseEntity.of(Optional.ofNullable(service.toggleActive(id)));
    }

    // DELETE /api/delivery-areas/1 : xoá khu vực (nếu chưa có đơn dùng)
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
