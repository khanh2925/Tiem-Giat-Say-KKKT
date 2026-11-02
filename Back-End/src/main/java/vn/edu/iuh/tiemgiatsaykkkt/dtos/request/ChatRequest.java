package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

// Câu hỏi gửi cho chatbot (phần Khánh)
public class ChatRequest {
    private String message;
    private String sessionId;   // mỗi cuộc trò chuyện một chuỗi; dùng cho trí nhớ hội thoại
    private Long customerId;    // null nếu khách chưa đăng nhập

    public ChatRequest() {
    }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public String getSessionId() { return sessionId; }
    public void setSessionId(String sessionId) { this.sessionId = sessionId; }
    public Long getCustomerId() { return customerId; }
    public void setCustomerId(Long customerId) { this.customerId = customerId; }
}
