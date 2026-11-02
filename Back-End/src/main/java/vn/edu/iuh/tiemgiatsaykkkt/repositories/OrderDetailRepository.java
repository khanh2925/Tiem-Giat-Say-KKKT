package vn.edu.iuh.tiemgiatsaykkkt.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.edu.iuh.tiemgiatsaykkkt.entities.OrderDetail;
import java.util.List;

@Repository
public interface OrderDetailRepository extends JpaRepository<OrderDetail, Long> {

    List<OrderDetail> findByOrderId(Long orderId);

    // Lịch sử dịch vụ của 1 khách: order.customer.id (dùng cho gợi ý AI, phần Thanh)
    List<OrderDetail> findByOrderCustomerId(Long customerId);
}
