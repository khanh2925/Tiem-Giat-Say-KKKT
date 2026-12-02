package vn.edu.iuh.tiemgiatsaykkkt.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.DeliverySessionRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.DeliverySessionResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliverySession;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.DeliverySessionRepository;

import java.time.LocalTime;
import java.util.List;
import java.util.Objects;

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

        LocalTime newStart = request.getStartTime() != null ? request.getStartTime() : existing.getStartTime();
        LocalTime newEnd = request.getEndTime() != null ? request.getEndTime() : existing.getEndTime();
        if (newStart != null && newEnd != null) {
            if (!newStart.isBefore(newEnd)) {
                throw new IllegalArgumentException("Giờ bắt đầu phải trước giờ kết thúc buổi");
            }
            for (DeliverySession other : repository.findAll()) {
                if (Objects.equals(other.getId(), id)) continue;
                if (other.getStartTime() == null || other.getEndTime() == null) continue;
                if (newStart.isBefore(other.getEndTime()) && other.getStartTime().isBefore(newEnd)) {
                    throw new IllegalArgumentException("Khung giờ bị chồng với buổi " + other.getName()
                            + " (" + hhmm(other.getStartTime()) + "–" + hhmm(other.getEndTime()) + ")");
                }
            }
        }
        existing.setStartTime(newStart);
        existing.setEndTime(newEnd);

        if (request.getIsActive() != null) {
            existing.setIsActive(request.getIsActive());
        }

        return toResponse(repository.save(existing));
    }

    private static String hhmm(LocalTime t) {
        return String.format("%02d:%02d", t.getHour(), t.getMinute());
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
