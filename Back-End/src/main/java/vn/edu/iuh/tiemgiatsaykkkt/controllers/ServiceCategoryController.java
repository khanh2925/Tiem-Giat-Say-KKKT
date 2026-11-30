package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.ServiceCategoryRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ServiceCategoryResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.ServiceCategory;
import vn.edu.iuh.tiemgiatsaykkkt.services.ServiceCategoryService;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/service-categories")
@RequiredArgsConstructor
public class ServiceCategoryController {

    private final ServiceCategoryService service;

    // GET /api/service-categories : xem danh sách
    @GetMapping
    public List<ServiceCategoryResponse> getAll() {
        return service.findAll().stream().map(ServiceCategoryController::toResponse).toList();
    }

    // GET /api/service-categories/1 : xem 1 danh mục
    @GetMapping("/{id}")
    public ResponseEntity<ServiceCategoryResponse> getById(@PathVariable Long id) {
        return ResponseEntity.of(Optional.ofNullable(service.findById(id)).map(ServiceCategoryController::toResponse));
    }

    // POST /api/service-categories : thêm mới, body JSON {"name": "Giặt sấy"}
    @PostMapping
    public ServiceCategoryResponse create(@Valid @RequestBody ServiceCategoryRequest request) {
        ServiceCategory category = new ServiceCategory();
        category.setName(request.getName());
        return toResponse(service.save(category));
    }

    // PUT /api/service-categories/1 : sửa
    @PutMapping("/{id}")
    public ResponseEntity<ServiceCategoryResponse> update(@PathVariable Long id,
                                                          @Valid @RequestBody ServiceCategoryRequest request) {
        if (service.findById(id) == null) {
            return ResponseEntity.notFound().build();
        }
        ServiceCategory category = new ServiceCategory();
        category.setId(id);
        category.setName(request.getName());
        return ResponseEntity.ok(toResponse(service.save(category)));
    }

    // DELETE /api/service-categories/1 : xóa
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (service.findById(id) == null) {
            return ResponseEntity.notFound().build();
        }
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    private static ServiceCategoryResponse toResponse(ServiceCategory c) {
        ServiceCategoryResponse res = new ServiceCategoryResponse();
        res.setId(c.getId());
        res.setName(c.getName());
        return res;
    }
}
