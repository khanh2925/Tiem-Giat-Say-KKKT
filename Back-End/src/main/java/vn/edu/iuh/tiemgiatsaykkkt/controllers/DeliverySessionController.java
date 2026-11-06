package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliverySession;
import vn.edu.iuh.tiemgiatsaykkkt.services.DeliverySessionService;

import java.util.List;

@RestController
@RequestMapping("/api/delivery-sessions")
public class DeliverySessionController {

    private final DeliverySessionService service;

    public DeliverySessionController(DeliverySessionService service) {
        this.service = service;
    }

    // GET /api/delivery-sessions                  : tất cả các ca
    // GET /api/delivery-sessions?activeOnly=true  : chỉ lấy ca đang bật (cho màn đặt hàng)
    @GetMapping
    public List<DeliverySession> getAll(@RequestParam(required = false, defaultValue = "false") boolean activeOnly) {
        if (activeOnly) {
            return service.findActiveSessions();
        }
        return service.findAll();
    }

    // GET /api/delivery-sessions/1 : xem chi tiết 1 ca
    @GetMapping("/{id}")
    public ResponseEntity<DeliverySession> getById(@PathVariable Long id) {
        DeliverySession session = service.findById(id);
        if (session == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(session);
    }

    // PUT /api/delivery-sessions/1  body: {"startTime":"08:00:00","endTime":"11:30:00","isActive":true}
    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody DeliverySession session) {
        try {
            DeliverySession updated = service.update(id, session);
            if (updated == null) {
                return ResponseEntity.notFound().build();
            }
            return ResponseEntity.ok(updated);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // PUT /api/delivery-sessions/1/toggle-active : bật / tắt ca
    @PutMapping("/{id}/toggle-active")
    public ResponseEntity<DeliverySession> toggleActive(@PathVariable Long id) {
        DeliverySession updated = service.toggleActive(id);
        if (updated == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(updated);
    }
}
