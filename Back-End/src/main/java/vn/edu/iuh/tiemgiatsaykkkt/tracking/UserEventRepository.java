package vn.edu.iuh.tiemgiatsaykkkt.tracking;

import org.springframework.data.mongodb.repository.Aggregation;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface UserEventRepository extends MongoRepository<UserEvent, String> {

    // Aggregation của MongoDB (thay câu GROUP BY của SQL): mỗi dịch vụ có bao nhiêu lần xem / thêm giỏ / đặt kể từ mốc ?0
    //   $match : chỉ lấy sự kiện từ mốc thời gian
    //   $group : gom theo (dịch vụ, loại sự kiện), đếm số bản ghi
    //   $project: đổi tên trường cho khớp ServiceEventCount
    @Aggregation(pipeline = {
            "{ $match: { createdAt: { $gte: ?0 } } }",
            "{ $group: { _id: { serviceId: '$serviceId', serviceName: '$serviceName', eventType: '$eventType' }, count: { $sum: 1 } } }",
            "{ $project: { _id: 0, serviceId: '$_id.serviceId', serviceName: '$_id.serviceName', eventType: '$_id.eventType', count: 1 } }"
    })
    List<ServiceEventCount> countByServiceSince(LocalDateTime from);
}
