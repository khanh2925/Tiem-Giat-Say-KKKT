package vn.edu.iuh.tiemgiatsaykkkt.repositories;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.edu.iuh.tiemgiatsaykkkt.entities.OrderDetail;
import java.util.Collection;
import java.util.List;

@Repository
public interface OrderDetailRepository extends JpaRepository<OrderDetail, Long> {

    @EntityGraph(attributePaths = "service")
    List<OrderDetail> findByOrderId(Long orderId);

    @EntityGraph(attributePaths = "service")
    List<OrderDetail> findByOrderIdIn(Collection<Long> orderIds);

    // Lịch sử dịch vụ của 1 khách: order.customer.id (dùng cho gợi ý AI, phần Thanh)
    @EntityGraph(attributePaths = "service")
    List<OrderDetail> findByOrderCustomerId(Long customerId);
}
