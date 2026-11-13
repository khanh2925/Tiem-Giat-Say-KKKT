package vn.edu.iuh.tiemgiatsaykkkt.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Review;

import java.util.List;

@Repository
public interface ReviewRepository extends JpaRepository<Review, Long> {

    // Mới nhất trước
    List<Review> findAllByOrderByCreatedAtDesc();

    List<Review> findByCustomerIdOrderByCreatedAtDesc(Long customerId);

    // Mỗi đơn chỉ được 1 đánh giá
    boolean existsByOrderId(Long orderId);
}
