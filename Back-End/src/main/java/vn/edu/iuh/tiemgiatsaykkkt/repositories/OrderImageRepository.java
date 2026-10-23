package vn.edu.iuh.tiemgiatsaykkkt.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.edu.iuh.tiemgiatsaykkkt.entities.OrderImage;
import java.util.List;

@Repository
public interface OrderImageRepository extends JpaRepository<OrderImage, Long> {

    List<OrderImage> findByOrderId(Long orderId);
}
