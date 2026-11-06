package vn.edu.iuh.tiemgiatsaykkkt.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliverySession;

import java.util.List;

@Repository
public interface DeliverySessionRepository extends JpaRepository<DeliverySession, Long> {
    List<DeliverySession> findByIsActiveTrue();
}
