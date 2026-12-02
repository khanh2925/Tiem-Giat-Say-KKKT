package vn.edu.iuh.tiemgiatsaykkkt.ai.chat;

// Câu hỏi gửi cho chatbot (phần Khôi)
public class ChatRequest {
    private String message;
    private String sessionId;   // mỗi cuộc trò chuyện một chuỗi; dùng cho trí nhớ hội thoại

    public ChatRequest() {
    }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public String getSessionId() { return sessionId; }
    public void setSessionId(String sessionId) { this.sessionId = sessionId; }
}
