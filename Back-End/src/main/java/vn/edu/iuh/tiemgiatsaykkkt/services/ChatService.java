package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.ChatRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ChatResponse;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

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

    private static final Logger log = LoggerFactory.getLogger(ChatService.class);
    private static final String BUSY_ANSWER =
            "Trợ lý đang quá tải, bạn thử hỏi lại sau ít phút hoặc gọi hotline 0909 686 868 nhé.";

    private final ChatClient chatClient;
    private final long timeoutSeconds;
    // mỗi câu hỏi một virtual thread (Java 21), rẻ nên không cần giới hạn số luồng
    private final ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor();

    public ChatService(ChatClient chatClient,
                       @Value("${kkkt.chat.timeout-seconds:40}") long timeoutSeconds) {
        this.chatClient = chatClient;
        this.timeoutSeconds = timeoutSeconds;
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
        // Chạy trong luồng riêng để đặt giới hạn thời gian: Gemini quá tải (503/429) thì thư viện
        // google-genai tự gọi lại mãi, không có giới hạn nào thì khách chỉ thấy "…" treo hoài
        Future<String> call = executor.submit(() -> chatClient.prompt()
                .user(request.getMessage())
                .advisors(a -> a.param(ChatMemory.CONVERSATION_ID, conversationId))
                .toolContext(toolContext)
                .call()
                .content());

        String answer;
        try {
            answer = call.get(timeoutSeconds, TimeUnit.SECONDS);
        } catch (TimeoutException e) {
            call.cancel(true);   // ngắt luồng đang chờ gọi lại Gemini
            log.warn("Chatbot quá {} giây chưa có trả lời (Gemini quá tải?)", timeoutSeconds);
            answer = BUSY_ANSWER;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            answer = BUSY_ANSWER;
        } catch (ExecutionException e) {
            log.warn("Chatbot lỗi khi gọi Gemini", e.getCause());
            answer = BUSY_ANSWER;
        }

        return new ChatResponse(answer, sessionId);
    }
}
