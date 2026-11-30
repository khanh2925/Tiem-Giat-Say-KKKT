package vn.edu.iuh.tiemgiatsaykkkt.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Payment;
import vn.edu.iuh.tiemgiatsaykkkt.enums.PaymentStatus;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {

    // 1 đơn có 1 thanh toán, không có thì trả về null
    Payment findByOrderId(Long orderId);

    // Lọc thanh toán thành công trong khoảng ngày ngay ở DB cho báo cáo doanh thu
    List<Payment> findByStatusAndPaymentDateGreaterThanEqualAndPaymentDateLessThan(
            PaymentStatus status, LocalDateTime startAt, LocalDateTime endAt);
}
