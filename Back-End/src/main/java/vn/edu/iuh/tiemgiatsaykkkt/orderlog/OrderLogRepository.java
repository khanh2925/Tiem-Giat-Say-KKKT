package vn.edu.iuh.tiemgiatsaykkkt.orderlog;

import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface OrderLogRepository extends MongoRepository<OrderLog, String> {

    // Dòng thời gian của 1 đơn, cũ trước mới sau (truy vấn theo tên hàm, viết giống JPA)
    List<OrderLog> findByOrderIdOrderByAtAsc(Long orderId);
}
