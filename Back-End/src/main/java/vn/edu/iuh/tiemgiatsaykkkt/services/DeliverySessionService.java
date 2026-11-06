package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliverySession;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.DeliverySessionRepository;

import java.util.List;

@Service
public class DeliverySessionService {

    private final DeliverySessionRepository repository;

    public DeliverySessionService(DeliverySessionRepository repository) {
        this.repository = repository;
    }

    public List<DeliverySession> findAll() {
        return repository.findAll();
    }

    public List<DeliverySession> findActiveSessions() {
        return repository.findByIsActiveTrue();
    }

    public DeliverySession findById(Long id) {
        return repository.findById(id).orElse(null);
    }

    @Transactional
    public DeliverySession update(Long id, DeliverySession updatedSession) {
        DeliverySession existing = repository.findById(id).orElse(null);
        if (existing == null) {
            return null;
        }

        if (updatedSession.getName() != null && !updatedSession.getName().trim().isEmpty()) {
            existing.setName(updatedSession.getName().trim());
        }

        if (updatedSession.getStartTime() != null && updatedSession.getEndTime() != null) {
            if (updatedSession.getStartTime().isAfter(updatedSession.getEndTime())) {
                throw new IllegalArgumentException("Giờ bắt đầu phải trước giờ kết thúc ca");
            }
            existing.setStartTime(updatedSession.getStartTime());
            existing.setEndTime(updatedSession.getEndTime());
        } else if (updatedSession.getStartTime() != null) {
            if (existing.getEndTime() != null && updatedSession.getStartTime().isAfter(existing.getEndTime())) {
                throw new IllegalArgumentException("Giờ bắt đầu phải trước giờ kết thúc ca");
            }
            existing.setStartTime(updatedSession.getStartTime());
        } else if (updatedSession.getEndTime() != null) {
            if (existing.getStartTime() != null && existing.getStartTime().isAfter(updatedSession.getEndTime())) {
                throw new IllegalArgumentException("Giờ bắt đầu phải trước giờ kết thúc ca");
            }
            existing.setEndTime(updatedSession.getEndTime());
        }

        existing.setIsActive(updatedSession.getIsActive());

        return repository.save(existing);
    }

    @Transactional
    public DeliverySession toggleActive(Long id) {
        DeliverySession existing = repository.findById(id).orElse(null);
        if (existing == null) {
            return null;
        }
        existing.setIsActive(!existing.getIsActive());
        return repository.save(existing);
    }
}
