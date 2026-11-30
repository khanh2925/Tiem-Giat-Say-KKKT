package vn.edu.iuh.tiemgiatsaykkkt.repositories;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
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

    // Tải sẵn customer, payment, orderDetails và service trong 1 truy vấn để tránh N+1 khi tổng hợp báo cáo
    @EntityGraph(attributePaths = {"customer", "payment", "orderDetails", "orderDetails.service"})
    @Query("SELECT DISTINCT o FROM Order o")
    List<Order> findAllForReport();
}
