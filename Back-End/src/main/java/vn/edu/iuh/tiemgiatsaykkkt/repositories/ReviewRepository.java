package vn.edu.iuh.tiemgiatsaykkkt.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Review;

import java.util.List;

@Repository
public interface ReviewRepository extends JpaRepository<Review, Long> {

    // Mới nhất trước
    List<Review> findAllByOrderByCreatedAtDesc();

    List<Review> findByCustomerIdOrderByCreatedAtDesc(Long customerId);

    // Đánh giá của các đơn có dùng dịch vụ này, mới nhất trước
    @Query("select r from Review r where exists (select d from OrderDetail d where d.order = r.order and d.service.id = :serviceId) order by r.createdAt desc")
    List<Review> findByServiceId(Long serviceId);

    // Mỗi đơn chỉ được 1 đánh giá
    boolean existsByOrderId(Long orderId);
}
