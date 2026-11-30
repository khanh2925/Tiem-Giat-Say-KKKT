package vn.edu.iuh.tiemgiatsaykkkt.tracking;


// 1 dòng kết quả của aggregation đếm trong MongoDB: dịch vụ X có N sự kiện loại Y (phần Thanh)
public record ServiceEventCount(Long serviceId, String serviceName, EventType eventType, Long count) {
}
