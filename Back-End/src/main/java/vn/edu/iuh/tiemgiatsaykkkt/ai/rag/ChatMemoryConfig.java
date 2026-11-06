package vn.edu.iuh.tiemgiatsaykkkt.ai.rag;

import org.springframework.ai.chat.client.advisor.vectorstore.QuestionAnswerAdvisor;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.ai.chat.memory.InMemoryChatMemoryRepository;
import org.springframework.ai.chat.memory.MessageWindowChatMemory;
import org.springframework.ai.chat.prompt.PromptTemplate;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Trí nhớ hội thoại + RAG cho chatbot (phần Kha).
 *
 *  - ChatMemory: giữ 20 tin nhắn gần nhất của mỗi cuộc trò chuyện (phân biệt bằng conversationId)
 *    trong RAM. Nhờ vậy khách hỏi "vậy phường 5 thì sao?" bot vẫn biết đang nói chuyện phí ship.
 *  - QuestionAnswerAdvisor: trước khi gửi câu hỏi cho Gemini, tìm trong vector store 4 đoạn gần nghĩa nhất
 *    (quy tắc tiệm, dịch vụ) rồi dán vào prompt làm "Thông tin tham khảo". Đó chính là RAG.
 */
@Configuration
public class ChatMemoryConfig {

    @Bean
    public ChatMemory chatMemory() {
        return MessageWindowChatMemory.builder()
                .chatMemoryRepository(new InMemoryChatMemoryRepository())
                .maxMessages(20)
                .build();
    }

    @Bean
    public QuestionAnswerAdvisor questionAnswerAdvisor(VectorStore vectorStore) {
        // Mẫu prompt tiếng Việt. Bắt buộc giữ 2 chỗ trống {query} và {question_answer_context}.
        String template = """
                {query}

                Thông tin tham khảo lấy từ tài liệu của tiệm (nếu không liên quan thì bỏ qua):
                ---------------------
                {question_answer_context}
                ---------------------
                Hãy trả lời dựa trên thông tin tham khảo ở trên và các công cụ được cung cấp. Nếu thông tin không đủ, nói rõ là chưa có thông tin.
                """;

        return QuestionAnswerAdvisor.builder(vectorStore)
                .searchRequest(SearchRequest.builder()
                        .topK(4)                     // lấy 4 đoạn gần nghĩa nhất
                        .similarityThreshold(0.45)   // dưới mức này coi như không liên quan
                        .filterExpression("type == 'rule'")   // chỉ lấy đoạn quy tắc của tiệm
                        .build())
                .promptTemplate(new PromptTemplate(template))
                .build();
    }
}
