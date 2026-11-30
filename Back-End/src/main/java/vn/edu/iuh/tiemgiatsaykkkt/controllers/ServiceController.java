package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.ServiceRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ServiceResponse;
import vn.edu.iuh.tiemgiatsaykkkt.security.CurrentUser;
import vn.edu.iuh.tiemgiatsaykkkt.services.ServiceCatalogService;

import java.util.List;

// Danh sách dịch vụ cho web khách (phần Khôi, use case Tra cứu dịch vụ)
//   GET /api/services                -> dịch vụ đang bán
//   GET /api/services?all=true       -> cả dịch vụ tạm ngưng (cho trang quản lý)
//   GET /api/services?categoryId=101 -> theo loại
//   GET /api/services/{id}
// Quản lý dịch vụ (Admin):
//   POST /api/services, PUT /api/services/{id}, PUT /api/services/{id}/toggle-active
@RestController
@RequestMapping("/api/services")
@RequiredArgsConstructor
public class ServiceController {

    private final ServiceCatalogService service;
    private final CurrentUser me;

    @GetMapping
    public List<ServiceResponse> getAll(@RequestParam(required = false) Long categoryId,
                                        @RequestParam(defaultValue = "false") boolean all) {
        return service.findAll(categoryId, all && me.isStaff());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ServiceResponse> getById(@PathVariable Long id) {
        return ResponseEntity.of(service.findById(id));
    }

    @PostMapping
    public ResponseEntity<ServiceResponse> create(@Valid @RequestBody ServiceRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ServiceResponse> update(@PathVariable Long id, @Valid @RequestBody ServiceRequest request) {
        return ResponseEntity.of(service.update(id, request));
    }

    @PutMapping("/{id}/toggle-active")
    public ResponseEntity<ServiceResponse> toggleActive(@PathVariable Long id) {
        return ResponseEntity.of(service.toggleActive(id));
    }
}
