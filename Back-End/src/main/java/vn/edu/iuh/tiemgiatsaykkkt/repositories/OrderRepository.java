package vn.edu.iuh.tiemgiatsaykkkt.repositories;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM Order o WHERE o.id = :id")
    Optional<Order> findByIdForUpdate(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM Order o WHERE o.id = :id AND o.deliveryPayosCode = :code")
    Optional<Order> findByDeliveryPayosCodeForUpdate(@Param("id") Long id, @Param("code") Long code);

    // Nạp payment cùng truy vấn để Hibernate khỏi kiểm tra OneToOne ngược cho từng đơn.
    @Override
    @EntityGraph(attributePaths = "payment")
    List<Order> findAll();

    @EntityGraph(attributePaths = "payment")
    List<Order> findByCustomerId(Long customerId);

    @EntityGraph(attributePaths = "payment")
    List<Order> findByStatus(OrderStatus status);

    boolean existsByPromotionId(Long promotionId);

    // Tải sẵn customer, payment, orderDetails và service trong 1 truy vấn để tránh N+1 khi tổng hợp báo cáo
    @EntityGraph(attributePaths = {"customer", "payment", "orderDetails", "orderDetails.service"})
    @Query("SELECT DISTINCT o FROM Order o")
    List<Order> findAllForReport();
}
