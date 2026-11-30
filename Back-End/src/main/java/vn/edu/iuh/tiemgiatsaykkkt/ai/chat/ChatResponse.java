package vn.edu.iuh.tiemgiatsaykkkt.ai.chat;

// Câu trả lời của chatbot (phần Khôi)
public class ChatResponse {
    private String answer;
    private String sessionId;
    private DonNhap donNhap;   // đơn nháp bot vừa soạn (null nếu không có), khung chat hiện nút "Đặt đơn này"

    public ChatResponse() {
    }

    public ChatResponse(String answer, String sessionId) {
        this.answer = answer;
        this.sessionId = sessionId;
    }

    public String getAnswer() { return answer; }
    public void setAnswer(String answer) { this.answer = answer; }
    public String getSessionId() { return sessionId; }
    public void setSessionId(String sessionId) { this.sessionId = sessionId; }
    public DonNhap getDonNhap() { return donNhap; }
    public void setDonNhap(DonNhap donNhap) { this.donNhap = donNhap; }
}
