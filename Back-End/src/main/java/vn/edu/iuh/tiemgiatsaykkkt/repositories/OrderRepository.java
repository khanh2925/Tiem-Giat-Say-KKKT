package vn.edu.iuh.tiemgiatsaykkkt.repositories;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import java.util.List;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    // Nạp payment cùng truy vấn để Hibernate khỏi kiểm tra OneToOne ngược cho từng đơn.
    @Override
    @EntityGraph(attributePaths = "payment")
    List<Order> findAll();

    @EntityGraph(attributePaths = "payment")
    List<Order> findByCustomerId(Long customerId);

    @EntityGraph(attributePaths = "payment")
    List<Order> findByStatus(OrderStatus status);

    // Đơn tại quầy chưa gắn tài khoản (để gắn khi khách đăng ký bằng SĐT đó)
}
