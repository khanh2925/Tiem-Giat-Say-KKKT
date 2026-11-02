package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import vn.edu.iuh.tiemgiatsaykkkt.enums.EventType;

// Front-End gửi lên khi khách xem một dịch vụ (phần Thanh). Thêm giỏ và đặt hàng thì server tự ghi.
public class UserEventRequest {
    private EventType eventType;
    private Long serviceId;
    private Long customerId;   // null nếu chưa đăng nhập
    private String sessionId;

    public UserEventRequest() {
    }

    public EventType getEventType() { return eventType; }
    public void setEventType(EventType eventType) { this.eventType = eventType; }
    public Long getServiceId() { return serviceId; }
    public void setServiceId(Long serviceId) { this.serviceId = serviceId; }
    public Long getCustomerId() { return customerId; }
    public void setCustomerId(Long customerId) { this.customerId = customerId; }
    public String getSessionId() { return sessionId; }
    public void setSessionId(String sessionId) { this.sessionId = sessionId; }
}
