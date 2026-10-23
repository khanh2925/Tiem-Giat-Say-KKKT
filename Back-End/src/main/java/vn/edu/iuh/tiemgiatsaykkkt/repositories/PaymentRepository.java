package vn.edu.iuh.tiemgiatsaykkkt.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Payment;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {

    // 1 đơn có 1 thanh toán, không có thì trả về null
    Payment findByOrderId(Long orderId);
}
