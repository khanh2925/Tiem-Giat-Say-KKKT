package vn.edu.iuh.tiemgiatsaykkkt.services;

import lombok.RequiredArgsConstructor;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.ServiceRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ServiceResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Service;
import vn.edu.iuh.tiemgiatsaykkkt.entities.ServiceCategory;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.ServiceCategoryRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.ServiceRepository;

import java.util.List;
import java.util.Optional;

@org.springframework.stereotype.Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ServiceCatalogService {
    private final ServiceRepository serviceRepository;
    private final ServiceCategoryRepository categoryRepository;

    public List<ServiceResponse> findAll(Long categoryId, boolean includeInactive) {
        return serviceRepository.findAllWithCategory().stream()
                .filter(service -> includeInactive || Boolean.TRUE.equals(service.getIsActive()))
                .filter(service -> categoryId == null || (service.getCategory() != null
                        && categoryId.equals(service.getCategory().getId())))
                .map(ServiceCatalogService::toResponse)
                .toList();
    }

    public Optional<ServiceResponse> findById(Long id) {
        return serviceRepository.findById(id).map(ServiceCatalogService::toResponse);
    }

    @Transactional
    public ServiceResponse create(ServiceRequest request) {
        Service service = new Service();
        applyRequest(service, request);
        service.setIsActive(request.getIsActive() == null || request.getIsActive());
        return toResponse(serviceRepository.save(service));
    }

    @Transactional
    public Optional<ServiceResponse> update(Long id, ServiceRequest request) {
        return serviceRepository.findById(id).map(service -> {
            applyRequest(service, request);
            if (request.getIsActive() != null) {
                service.setIsActive(request.getIsActive());
            }
            return toResponse(serviceRepository.save(service));
        });
    }

    @Transactional
    public Optional<ServiceResponse> toggleActive(Long id) {
        return serviceRepository.findById(id).map(service -> {
            service.setIsActive(!Boolean.TRUE.equals(service.getIsActive()));
            return toResponse(serviceRepository.save(service));
        });
    }

    // Kiểm tra dữ liệu rồi chép vào entity (chưa đụng isActive)
    private void applyRequest(Service s, ServiceRequest request) {
        if (request.getName() == null || request.getName().trim().isEmpty()) {
            throw new IllegalArgumentException("Tên dịch vụ không được để trống");
        }
        Double price = request.getPrice();
        if (price == null || !Double.isFinite(price) || price < 1000 || price > 10_000_000
                || Math.abs(price - Math.round(price)) > 1e-9) {
            throw new IllegalArgumentException("Giá dịch vụ phải là số nguyên từ 1.000 đến 10.000.000 đ");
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

    private static ServiceResponse toResponse(Service s) {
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
