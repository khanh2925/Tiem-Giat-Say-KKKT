package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.entities.ServiceCategory;
import vn.edu.iuh.tiemgiatsaykkkt.services.ServiceCategoryService;

import java.util.List;

@RestController
@RequestMapping("/api/service-categories")
public class ServiceCategoryController {

    private final ServiceCategoryService service;

    public ServiceCategoryController(ServiceCategoryService service) {
        this.service = service;
    }

    // GET /api/service-categories : xem danh sách
    @GetMapping
    public List<ServiceCategory> getAll() {
        return service.findAll();
    }

    // GET /api/service-categories/1 : xem 1 danh mục
    @GetMapping("/{id}")
    public ResponseEntity<ServiceCategory> getById(@PathVariable Long id) {
        ServiceCategory category = service.findById(id);
        if (category == null) {
            return ResponseEntity.notFound().build();     // 404
        }
        return ResponseEntity.ok(category);              // 200
    }

    // POST /api/service-categories : thêm mới, body JSON {"name": "Giặt sấy"}
    @PostMapping
    public ServiceCategory create(@RequestBody ServiceCategory category) {
        return service.save(category);
    }

    // PUT /api/service-categories/1 : sửa
    @PutMapping("/{id}")
    public ResponseEntity<ServiceCategory> update(@PathVariable Long id, @RequestBody ServiceCategory category) {
        if (service.findById(id) == null) {
            return ResponseEntity.notFound().build();
        }
        category.setId(id);
        return ResponseEntity.ok(service.save(category));
    }

    // DELETE /api/service-categories/1 : xóa
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (service.findById(id) == null) {
            return ResponseEntity.notFound().build();
        }
        service.delete(id);
        return ResponseEntity.noContent().build();        // 204
    }
}
