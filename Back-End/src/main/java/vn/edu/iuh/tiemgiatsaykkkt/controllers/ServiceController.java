package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ServiceResponse;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.ServiceRepository;

import java.util.ArrayList;
import java.util.List;

// Danh sách dịch vụ cho web khách (phần Khôi, use case Tra cứu dịch vụ)
//   GET /api/services                -> dịch vụ đang bán
//   GET /api/services?all=true       -> cả dịch vụ tạm ngưng (cho trang quản lý)
//   GET /api/services?categoryId=101 -> theo loại
//   GET /api/services/{id}
@RestController
@RequestMapping("/api/services")
public class ServiceController {

    private final ServiceRepository serviceRepository;

    public ServiceController(ServiceRepository serviceRepository) {
        this.serviceRepository = serviceRepository;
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
