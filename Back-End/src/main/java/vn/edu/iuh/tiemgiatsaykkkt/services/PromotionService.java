package vn.edu.iuh.tiemgiatsaykkkt.services;

import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.PromotionRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.PromotionResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Promotion;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.OrderRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PromotionRepository;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class PromotionService {

    private final PromotionRepository repository;
    private final OrderRepository orderRepository;

    public List<PromotionResponse> findAll() {
        return toResponseList(repository.findAll());
    }

    // Lấy các khuyến mãi đang kích hoạt và còn hiệu lực vào ngày hôm nay
    public List<PromotionResponse> findActivePromotions() {
        LocalDate today = LocalDate.now();
        return toResponseList(repository.findValidPromotions(today));
    }

    // Trang Khuyến mãi của khách: đang chạy + sắp chạy
    public List<PromotionResponse> findCurrentAndUpcoming() {
        return toResponseList(repository.findNotEnded(LocalDate.now()));
    }

    // Lấy các khuyến mãi hợp lệ vào ngày hôm nay thỏa mãn số kg
    public List<PromotionResponse> findValidPromotionsForKg(Integer kg) {
        LocalDate today = LocalDate.now();
        if (kg == null) {
            return toResponseList(repository.findValidPromotions(today));
        }
        return toResponseList(repository.findValidPromotionsForKg(today, kg));
    }

    public PromotionResponse findById(Long id) {
        Promotion promotion = repository.findById(id).orElse(null);
        if (promotion == null) {
            return null;
        }
        return toResponse(promotion);
    }

    @Transactional
    public PromotionResponse create(PromotionRequest request) {
        validateRequest(request, null);
        if (request.getEndDate() != null && request.getEndDate().isBefore(java.time.LocalDate.now())) {
            throw new IllegalArgumentException("Ngày kết thúc không được trước hôm nay");
        }

        Promotion promotion = new Promotion();
        promotion.setName(request.getName().trim());
        promotion.setStartDate(request.getStartDate());
        promotion.setEndDate(request.getEndDate());
        promotion.setKg(request.getKg() != null ? request.getKg() : 0);
        promotion.setDiscount(request.getDiscount());
        promotion.setActive(request.getActive() != null ? request.getActive() : true);

        return toResponse(repository.save(promotion));
    }

    @Transactional
    public PromotionResponse update(Long id, PromotionRequest request) {
        Promotion existing = repository.findById(id).orElse(null);
        if (existing == null) {
            return null;
        }

        validateRequest(request, id);
        if (request.getEndDate() != null && !request.getEndDate().equals(existing.getEndDate())
                && request.getEndDate().isBefore(java.time.LocalDate.now())) {
            throw new IllegalArgumentException("Ngày kết thúc không được trước hôm nay");
        }

        int existingKg = existing.getKg() != null ? existing.getKg() : 0;
        int requestedKg = request.getKg() != null ? request.getKg() : 0;
        boolean discountOrKgChanged = !Objects.equals(existing.getDiscount(), request.getDiscount())
                || existingKg != requestedKg;
        if (discountOrKgChanged && orderRepository.existsByPromotionId(id)) {
            throw new IllegalArgumentException("Khuyến mãi đã có đơn dùng, hãy tạo khuyến mãi mới");
        }

        existing.setName(request.getName().trim());
        existing.setStartDate(request.getStartDate());
        existing.setEndDate(request.getEndDate());
        existing.setKg(requestedKg);
        existing.setDiscount(request.getDiscount());
        if (request.getActive() != null) {
            existing.setActive(request.getActive());
        }

        return toResponse(repository.save(existing));
    }

    @Transactional
    public PromotionResponse toggleActive(Long id) {
        Promotion existing = repository.findById(id).orElse(null);
        if (existing == null) {
            return null;
        }
        boolean current = Boolean.TRUE.equals(existing.getActive());
        existing.setActive(!current);
        return toResponse(repository.save(existing));
    }

    @Transactional
    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new IllegalArgumentException("Không tìm thấy chương trình khuyến mãi id = " + id);
        }
        try {
            repository.deleteById(id);
            repository.flush();
        } catch (DataIntegrityViolationException e) {
            throw new IllegalArgumentException("Không thể xoá khuyến mãi này vì đã có đơn hàng áp dụng. Vui lòng chuyển trạng thái sang tạm ngưng.");
        }
    }

    private void validateRequest(PromotionRequest request, Long excludeId) {
        if (request.getName() == null || request.getName().trim().isEmpty()) {
            throw new IllegalArgumentException("Tên chương trình khuyến mãi không được để trống");
        }
        String cleanName = request.getName().trim();
        if (excludeId == null) {
            if (repository.existsByNameIgnoreCase(cleanName)) {
                throw new IllegalArgumentException("Tên chương trình khuyến mãi '" + cleanName + "' đã tồn tại");
            }
        } else {
            if (repository.existsByNameIgnoreCaseAndIdNot(cleanName, excludeId)) {
                throw new IllegalArgumentException("Tên chương trình khuyến mãi '" + cleanName + "' đã được sử dụng");
            }
        }

        if (request.getStartDate() == null) {
            throw new IllegalArgumentException("Ngày bắt đầu không được để trống");
        }
        if (request.getEndDate() == null) {
            throw new IllegalArgumentException("Ngày kết thúc không được để trống");
        }
        if (request.getStartDate().isAfter(request.getEndDate())) {
            throw new IllegalArgumentException("Ngày kết thúc không được trước ngày bắt đầu");
        }

        // Mức giảm tính theo %, chỉ nhận 1–100 (tránh tổng tiền âm)
        if (request.getDiscount() == null || request.getDiscount() < 1 || request.getDiscount() > 100) {
            throw new IllegalArgumentException("Mức giảm phải từ 1 đến 100%");
        }

        if (request.getKg() != null && request.getKg() < 0) {
            throw new IllegalArgumentException("Điều kiện số kg không được âm");
        }
    }

    private PromotionResponse toResponse(Promotion promotion) {
        PromotionResponse res = new PromotionResponse();
        res.setId(promotion.getId());
        res.setName(promotion.getName());
        res.setStartDate(promotion.getStartDate());
        res.setEndDate(promotion.getEndDate());
        res.setKg(promotion.getKg());
        res.setDiscount(promotion.getDiscount());
        res.setActive(promotion.getActive());

        LocalDate today = LocalDate.now();
        boolean isActive = Boolean.TRUE.equals(promotion.getActive());
        boolean inDateRange = !today.isBefore(promotion.getStartDate()) && !today.isAfter(promotion.getEndDate());
        res.setIsValidNow(isActive && inDateRange);

        return res;
    }

    private List<PromotionResponse> toResponseList(List<Promotion> promotions) {
        List<PromotionResponse> list = new ArrayList<>();
        for (Promotion p : promotions) {
            list.add(toResponse(p));
        }
        return list;
    }
}
