package vn.edu.iuh.tiemgiatsaykkkt.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.edu.iuh.tiemgiatsaykkkt.entities.SupportRequest;
import vn.edu.iuh.tiemgiatsaykkkt.enums.SupportStatus;

import java.util.List;

@Repository
public interface SupportRequestRepository extends JpaRepository<SupportRequest, Long> {

    List<SupportRequest> findAllByOrderByCreatedAtDesc();

    List<SupportRequest> findByStatusOrderByCreatedAtDesc(SupportStatus status);

    List<SupportRequest> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
}
