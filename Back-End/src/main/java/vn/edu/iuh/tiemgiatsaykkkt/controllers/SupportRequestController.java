package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.SupportRequestRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.SupportRespondRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.SupportRequestResponse;
import vn.edu.iuh.tiemgiatsaykkkt.services.SupportRequestService;

import java.util.List;

@RestController
@RequestMapping("/api/support-requests")
public class SupportRequestController {

    private final SupportRequestService service;

    public SupportRequestController(SupportRequestService service) {
        this.service = service;
    }

    // GET /api/support-requests                : tất cả, mới nhất trước
    // GET /api/support-requests?status=PENDING : lọc theo trạng thái
    @GetMapping
    public ResponseEntity<?> getAll(@RequestParam(required = false) String status) {
        try {
            return ResponseEntity.ok(service.findAll(status));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // GET /api/support-requests/customer/5 : yêu cầu của 1 khách
    @GetMapping("/customer/{customerId}")
    public List<SupportRequestResponse> getByCustomer(@PathVariable Long customerId) {
        return service.findByCustomer(customerId);
    }

    // GET /api/support-requests/1 : chi tiết 1 yêu cầu
    @GetMapping("/{id}")
    public ResponseEntity<SupportRequestResponse> getById(@PathVariable Long id) {
        SupportRequestResponse response = service.findById(id);
        if (response == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(response);
    }

    // POST /api/support-requests : khách gửi yêu cầu hỗ trợ
    @PostMapping
    public ResponseEntity<?> create(@RequestBody SupportRequestRequest request) {
        try {
            SupportRequestResponse created = service.create(request);
            return ResponseEntity.status(HttpStatus.CREATED).body(created);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // PUT /api/support-requests/1/respond : nhân viên phản hồi + đổi trạng thái
    @PutMapping("/{id}/respond")
    public ResponseEntity<?> respond(@PathVariable Long id, @RequestBody SupportRespondRequest request) {
        try {
            SupportRequestResponse updated = service.respond(id, request);
            if (updated == null) {
                return ResponseEntity.notFound().build();
            }
            return ResponseEntity.ok(updated);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
