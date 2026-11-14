package vn.edu.iuh.tiemgiatsaykkkt.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import java.util.List;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    // Spring Data tự sinh câu truy vấn theo tên hàm
    List<Order> findByCustomerId(Long customerId);

    List<Order> findByStatus(OrderStatus status);

    // Đơn tại quầy chưa gắn tài khoản (để gắn khi khách đăng ký bằng SĐT đó)
    List<Order> findByCustomerIsNullAndCustomerPhoneIsNotNull();
}
