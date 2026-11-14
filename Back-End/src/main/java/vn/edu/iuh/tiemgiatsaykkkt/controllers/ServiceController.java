package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.ServiceRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ServiceResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.ServiceCategory;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.ServiceCategoryRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.ServiceRepository;

import java.util.ArrayList;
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
public class ServiceController {

    private final ServiceRepository serviceRepository;
    private final ServiceCategoryRepository categoryRepository;

    public ServiceController(ServiceRepository serviceRepository, ServiceCategoryRepository categoryRepository) {
        this.serviceRepository = serviceRepository;
        this.categoryRepository = categoryRepository;
    }

    @GetMapping
    public List<ServiceResponse> getAll(@RequestParam(required = false) Long categoryId,
                                        @RequestParam(defaultValue = "false") boolean all) {
        List<ServiceResponse> result = new ArrayList<>();
        for (vn.edu.iuh.tiemgiatsaykkkt.entities.Service s : serviceRepository.findAll()) {
            boolean active = s.getIsActive() != null && s.getIsActive();
            if (!all && !active) {
                continue;
            }
            if (categoryId != null && (s.getCategory() == null || !categoryId.equals(s.getCategory().getId()))) {
                continue;
            }
            result.add(toResponse(s));
        }
        return result;
    }

    @GetMapping("/{id}")
    public ResponseEntity<ServiceResponse> getById(@PathVariable Long id) {
        vn.edu.iuh.tiemgiatsaykkkt.entities.Service s = serviceRepository.findById(id).orElse(null);
        if (s == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(toResponse(s));
    }

    // POST /api/services : thêm dịch vụ mới
    @PostMapping
    public ResponseEntity<?> create(@RequestBody ServiceRequest request) {
        try {
            vn.edu.iuh.tiemgiatsaykkkt.entities.Service s = new vn.edu.iuh.tiemgiatsaykkkt.entities.Service();
            applyRequest(s, request);
            // Không gửi isActive thì mặc định đang bán
            s.setIsActive(request.getIsActive() != null ? request.getIsActive() : true);
            return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(serviceRepository.save(s)));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // PUT /api/services/1 : sửa dịch vụ
    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody ServiceRequest request) {
        vn.edu.iuh.tiemgiatsaykkkt.entities.Service s = serviceRepository.findById(id).orElse(null);
        if (s == null) {
            return ResponseEntity.notFound().build();
        }
        try {
            applyRequest(s, request);
            if (request.getIsActive() != null) {
                s.setIsActive(request.getIsActive());
            }
            return ResponseEntity.ok(toResponse(serviceRepository.save(s)));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // PUT /api/services/1/toggle-active : bật / tắt bán dịch vụ
    @PutMapping("/{id}/toggle-active")
    public ResponseEntity<ServiceResponse> toggleActive(@PathVariable Long id) {
        vn.edu.iuh.tiemgiatsaykkkt.entities.Service s = serviceRepository.findById(id).orElse(null);
        if (s == null) {
            return ResponseEntity.notFound().build();
        }
        s.setIsActive(!Boolean.TRUE.equals(s.getIsActive()));
        return ResponseEntity.ok(toResponse(serviceRepository.save(s)));
    }

    // Kiểm tra dữ liệu rồi chép vào entity (chưa đụng isActive)
    private void applyRequest(vn.edu.iuh.tiemgiatsaykkkt.entities.Service s, ServiceRequest request) {
        if (request.getName() == null || request.getName().trim().isEmpty()) {
            throw new IllegalArgumentException("Tên dịch vụ không được để trống");
        }
        if (request.getPrice() == null || request.getPrice() <= 0) {
            throw new IllegalArgumentException("Giá dịch vụ phải lớn hơn 0");
        }
        if (request.getCategoryId() == null) {
            throw new IllegalArgumentException("Vui lòng chọn loại dịch vụ");
        }
        if (!"KG".equals(request.getUnit()) && !"ITEM".equals(request.getUnit())) {
            throw new IllegalArgumentException("Đơn vị tính chỉ là KG hoặc ITEM");
        }
        // Tên không trùng với dịch vụ khác (s.getId() == null là đang thêm mới)
        var same = serviceRepository.findFirstByNameIgnoreCase(request.getName().trim());
        if (same.isPresent() && !same.get().getId().equals(s.getId())) {
            throw new IllegalArgumentException("Đã có dịch vụ tên \"" + request.getName().trim() + "\"");
        }
        ServiceCategory category = categoryRepository.findById(request.getCategoryId()).orElse(null);
        if (category == null) {
            throw new IllegalArgumentException("Không tìm thấy loại dịch vụ id = " + request.getCategoryId());
        }
        s.setName(request.getName().trim());
        s.setDescription(request.getDescription());
        s.setPrice(request.getPrice());
        s.setUnit(request.getUnit());
        s.setImageUrl(request.getImageUrl());
        s.setCategory(category);
    }

    public static ServiceResponse toResponse(vn.edu.iuh.tiemgiatsaykkkt.entities.Service s) {
        ServiceResponse r = new ServiceResponse();
        r.setId(s.getId());
        r.setName(s.getName());
        r.setDescription(s.getDescription());
        r.setPrice(s.getPrice());
        r.setUnit(s.getUnit());
        r.setIsActive(s.getIsActive());
        r.setImageUrl(s.getImageUrl());
        if (s.getCategory() != null) {
            r.setCategoryId(s.getCategory().getId());
            r.setCategoryName(s.getCategory().getName());
        }
        return r;
    }
}
