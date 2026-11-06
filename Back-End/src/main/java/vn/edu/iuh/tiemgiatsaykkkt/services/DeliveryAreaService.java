package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliveryArea;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.DeliveryAreaRepository;

import java.util.List;

@Service
public class DeliveryAreaService {

    private final DeliveryAreaRepository repository;

    public DeliveryAreaService(DeliveryAreaRepository repository) {
        this.repository = repository;
    }

    public List<DeliveryArea> findAll() {
        return repository.findAll();
    }

    public List<DeliveryArea> findActiveAreas() {
        return repository.findByIsActiveTrue();
    }

    public DeliveryArea findById(Long id) {
        return repository.findById(id).orElse(null);
    }

    @Transactional
    public DeliveryArea save(DeliveryArea area) {
        if (area.getName() == null || area.getName().trim().isEmpty()) {
            throw new IllegalArgumentException("Tên khu vực không được để trống");
        }
        String cleanName = area.getName().trim();
        if (repository.existsByNameIgnoreCase(cleanName)) {
            throw new IllegalArgumentException("Tên khu vực '" + cleanName + "' đã tồn tại");
        }
        if (area.getFeePerTurn() < 0) {
            throw new IllegalArgumentException("Phí giao nhận mỗi lượt không được âm");
        }

        area.setName(cleanName);
        return repository.save(area);
    }

    @Transactional
    public DeliveryArea update(Long id, DeliveryArea updatedArea) {
        DeliveryArea existing = repository.findById(id).orElse(null);
        if (existing == null) {
            return null;
        }

        if (updatedArea.getName() == null || updatedArea.getName().trim().isEmpty()) {
            throw new IllegalArgumentException("Tên khu vực không được để trống");
        }
        String cleanName = updatedArea.getName().trim();
        if (repository.existsByNameIgnoreCaseAndIdNot(cleanName, id)) {
            throw new IllegalArgumentException("Tên khu vực '" + cleanName + "' đã được sử dụng bởi khu vực khác");
        }
        if (updatedArea.getFeePerTurn() < 0) {
            throw new IllegalArgumentException("Phí giao nhận mỗi lượt không được âm");
        }

        existing.setName(cleanName);
        existing.setFeePerTurn(updatedArea.getFeePerTurn());
        existing.setIsActive(updatedArea.getIsActive());

        return repository.save(existing);
    }

    @Transactional
    public DeliveryArea toggleActive(Long id) {
        DeliveryArea existing = repository.findById(id).orElse(null);
        if (existing == null) {
            return null;
        }
        existing.setIsActive(!existing.getIsActive());
        return repository.save(existing);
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
}
