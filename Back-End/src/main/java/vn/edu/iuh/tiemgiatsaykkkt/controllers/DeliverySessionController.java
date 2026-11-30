package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.DeliverySessionRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.DeliverySessionResponse;
import vn.edu.iuh.tiemgiatsaykkkt.services.DeliverySessionService;
import java.util.Optional;

import java.util.List;

@RestController
@RequestMapping("/api/delivery-sessions")
@RequiredArgsConstructor
public class DeliverySessionController {

    private final DeliverySessionService service;

    // GET /api/delivery-sessions                  : tất cả các ca
    // GET /api/delivery-sessions?activeOnly=true  : chỉ lấy ca đang bật (cho màn đặt hàng)
    @GetMapping
    public List<DeliverySessionResponse> getAll(@RequestParam(required = false, defaultValue = "false") boolean activeOnly) {
        if (activeOnly) {
            return service.findActiveSessions();
        }
        return service.findAll();
    }

    // GET /api/delivery-sessions/1 : xem chi tiết 1 ca
    @GetMapping("/{id}")
    public ResponseEntity<DeliverySessionResponse> getById(@PathVariable Long id) {
        return ResponseEntity.of(Optional.ofNullable(service.findById(id)));
    }

    // PUT /api/delivery-sessions/1  body: {"startTime":"08:00:00","endTime":"11:30:00","isActive":true}
    @PutMapping("/{id}")
    public ResponseEntity<DeliverySessionResponse> update(@PathVariable Long id, @RequestBody DeliverySessionRequest request) {
        return ResponseEntity.of(Optional.ofNullable(service.update(id, request)));
    }

    // PUT /api/delivery-sessions/1/toggle-active : bật / tắt ca
    @PutMapping("/{id}/toggle-active")
    public ResponseEntity<DeliverySessionResponse> toggleActive(@PathVariable Long id) {
        return ResponseEntity.of(Optional.ofNullable(service.toggleActive(id)));
    }
}
