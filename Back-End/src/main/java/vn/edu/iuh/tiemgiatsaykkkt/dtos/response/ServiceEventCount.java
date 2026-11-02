package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import vn.edu.iuh.tiemgiatsaykkkt.enums.EventType;

// 1 dòng kết quả của câu SQL đếm: dịch vụ X có N sự kiện loại Y (phần Thanh)
public record ServiceEventCount(Long serviceId, String serviceName, EventType eventType, Long count) {
}
