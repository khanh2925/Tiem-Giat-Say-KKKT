package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.stereotype.Service;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.ChatRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ChatResponse;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Chatbot hỏi đáp của tiệm (phần Khánh).
 *
 * Một lần gọi chat đi qua các bước (Spring AI làm tự động nhờ cấu hình ở AiConfig):
 *   1. MessageChatMemoryAdvisor lấy các câu trước của cùng sessionId gắn vào.
 *   2. QuestionAnswerAdvisor tìm trong vector store, dán "Thông tin tham khảo" vào prompt (RAG).
 *   3. Gửi Gemini. Nếu Gemini thấy cần số liệu, nó yêu cầu gọi tool (traCuuDon, timDichVu, phiShip...),
 *      Spring AI chạy hàm Java, trả kết quả lại cho Gemini, Gemini viết câu trả lời cuối.
 *   4. Câu hỏi + câu trả lời được lưu vào ChatMemory cho lần sau.
 */
@Service
public class ChatService {

    private final ChatClient chatClient;

    public ChatService(ChatClient chatClient) {
        this.chatClient = chatClient;
    }

    public ChatResponse chat(ChatRequest request) {
        String sessionId = request.getSessionId();
        if (sessionId == null || sessionId.isBlank()) {
            sessionId = UUID.randomUUID().toString();   // cuộc trò chuyện mới
        }

        // customerId do server đặt vào toolContext: tool donCuaToi đọc từ đây, khách không tự khai id người khác được
        Map<String, Object> toolContext = new HashMap<>();
        toolContext.put("customerId", request.getCustomerId() == null ? 0L : request.getCustomerId());

        final String conversationId = sessionId;
        String answer = chatClient.prompt()
                .user(request.getMessage())
                .advisors(a -> a.param(ChatMemory.CONVERSATION_ID, conversationId))
                .toolContext(toolContext)
                .call()
                .content();

        return new ChatResponse(answer, sessionId);
    }
}
