package vn.edu.iuh.tiemgiatsaykkkt.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.DeliverySessionRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.DeliverySessionResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliverySession;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.DeliverySessionRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
public class DeliverySessionService {

    private final DeliverySessionRepository repository;

    public List<DeliverySessionResponse> findAll() {
        return repository.findAll().stream().map(DeliverySessionService::toResponse).toList();
    }

    public List<DeliverySessionResponse> findActiveSessions() {
        return repository.findByIsActiveTrue().stream().map(DeliverySessionService::toResponse).toList();
    }

    public DeliverySessionResponse findById(Long id) {
        return repository.findById(id).map(DeliverySessionService::toResponse).orElse(null);
    }

    @Transactional
    public DeliverySessionResponse update(Long id, DeliverySessionRequest request) {
        DeliverySession existing = repository.findById(id).orElse(null);
        if (existing == null) {
            return null;
        }

        if (request.getName() != null && !request.getName().trim().isEmpty()) {
            existing.setName(request.getName().trim());
        }

        if (request.getStartTime() != null && request.getEndTime() != null) {
            if (request.getStartTime().isAfter(request.getEndTime())) {
                throw new IllegalArgumentException("Giờ bắt đầu phải trước giờ kết thúc ca");
            }
            existing.setStartTime(request.getStartTime());
            existing.setEndTime(request.getEndTime());
        } else if (request.getStartTime() != null) {
            if (existing.getEndTime() != null && request.getStartTime().isAfter(existing.getEndTime())) {
                throw new IllegalArgumentException("Giờ bắt đầu phải trước giờ kết thúc ca");
            }
            existing.setStartTime(request.getStartTime());
        } else if (request.getEndTime() != null) {
            if (existing.getStartTime() != null && existing.getStartTime().isAfter(request.getEndTime())) {
                throw new IllegalArgumentException("Giờ bắt đầu phải trước giờ kết thúc ca");
            }
            existing.setEndTime(request.getEndTime());
        }

        if (request.getIsActive() != null) {
            existing.setIsActive(request.getIsActive());
        }

        return toResponse(repository.save(existing));
    }

    @Transactional
    public DeliverySessionResponse toggleActive(Long id) {
        DeliverySession existing = repository.findById(id).orElse(null);
        if (existing == null) {
            return null;
        }
        existing.setIsActive(!existing.getIsActive());
        return toResponse(repository.save(existing));
    }

    private static DeliverySessionResponse toResponse(DeliverySession session) {
        return new DeliverySessionResponse(session.getId(), session.getName(), session.getStartTime(),
                session.getEndTime(), session.getIsActive());
    }
}
