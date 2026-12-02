package vn.edu.iuh.tiemgiatsaykkkt.services;

import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.DeliveryAreaRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.DeliveryAreaResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliveryArea;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.DeliveryAreaRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
public class DeliveryAreaService {

    private final DeliveryAreaRepository repository;

    public List<DeliveryAreaResponse> findAll() {
        return repository.findAll().stream().map(DeliveryAreaService::toResponse).toList();
    }

    public List<DeliveryAreaResponse> findActiveAreas() {
        return repository.findByIsActiveTrue().stream().map(DeliveryAreaService::toResponse).toList();
    }

    public DeliveryAreaResponse findById(Long id) {
        return repository.findById(id).map(DeliveryAreaService::toResponse).orElse(null);
    }

    @Transactional
    public DeliveryAreaResponse save(DeliveryAreaRequest request) {
        if (request.getName() == null || request.getName().trim().isEmpty()) {
            throw new IllegalArgumentException("Tên khu vực không được để trống");
        }
        String cleanName = request.getName().trim();
        if (repository.existsByNameIgnoreCase(cleanName)) {
            throw new IllegalArgumentException("Tên khu vực '" + cleanName + "' đã tồn tại");
        }
        validateFee(request.getFeePerTurn());

        DeliveryArea area = new DeliveryArea();
        area.setName(cleanName);
        area.setFeePerTurn(Math.round(request.getFeePerTurn()));
        area.setIsActive(request.getIsActive() == null || request.getIsActive());
        return toResponse(repository.save(area));
    }

    @Transactional
    public DeliveryAreaResponse update(Long id, DeliveryAreaRequest request) {
        DeliveryArea existing = repository.findById(id).orElse(null);
        if (existing == null) {
            return null;
        }

        if (request.getName() == null || request.getName().trim().isEmpty()) {
            throw new IllegalArgumentException("Tên khu vực không được để trống");
        }
        String cleanName = request.getName().trim();
        if (repository.existsByNameIgnoreCaseAndIdNot(cleanName, id)) {
            throw new IllegalArgumentException("Tên khu vực '" + cleanName + "' đã được sử dụng bởi khu vực khác");
        }
        validateFee(request.getFeePerTurn());

        existing.setName(cleanName);
        existing.setFeePerTurn(Math.round(request.getFeePerTurn()));
        if (request.getIsActive() != null) {
            existing.setIsActive(request.getIsActive());
        }

        return toResponse(repository.save(existing));
    }

    private void validateFee(Double fee) {
        if (fee == null || Double.isNaN(fee) || Double.isInfinite(fee)) {
            throw new IllegalArgumentException("Phí giao nhận mỗi lượt không được để trống");
        }
        if (fee < 0 || fee > 200_000) {
            throw new IllegalArgumentException("Phí giao nhận mỗi lượt phải từ 0 đến 200.000 đ");
        }
        if (fee != Math.floor(fee)) {
            throw new IllegalArgumentException("Phí giao nhận mỗi lượt phải là số nguyên đồng");
        }
    }

    @Transactional
    public DeliveryAreaResponse toggleActive(Long id) {
        DeliveryArea existing = repository.findById(id).orElse(null);
        if (existing == null) {
            return null;
        }
        existing.setIsActive(!existing.getIsActive());
        return toResponse(repository.save(existing));
    }

    @Transactional
    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new IllegalArgumentException("Không tìm thấy khu vực với id = " + id);
        }
        try {
            repository.deleteById(id);
            repository.flush();
        } catch (DataIntegrityViolationException e) {
            throw new IllegalArgumentException("Không thể xoá khu vực này vì đã phát sinh đơn hàng hoặc phân công liên quan. Vui lòng chuyển trạng thái sang tạm ngưng.");
        }
    }

    private static DeliveryAreaResponse toResponse(DeliveryArea area) {
        return new DeliveryAreaResponse(area.getId(), area.getName(), area.getFeePerTurn(), area.getIsActive());
    }
}
