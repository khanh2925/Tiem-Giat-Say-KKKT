package vn.edu.iuh.tiemgiatsaykkkt.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliveryImage;

import java.util.Collection;
import java.util.List;

@Repository
public interface DeliveryImageRepository extends JpaRepository<DeliveryImage, Long> {
    List<DeliveryImage> findByDeliveryAssignmentId(Long deliveryAssignmentId);

    List<DeliveryImage> findByDeliveryAssignmentIdIn(Collection<Long> deliveryAssignmentIds);
}
