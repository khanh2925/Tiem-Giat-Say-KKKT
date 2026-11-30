package vn.edu.iuh.tiemgiatsaykkkt.ai.chat;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.MessageChatMemoryAdvisor;
import org.springframework.ai.chat.client.advisor.vectorstore.QuestionAnswerAdvisor;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import vn.edu.iuh.tiemgiatsaykkkt.ai.tools.DatDonTools;
import vn.edu.iuh.tiemgiatsaykkkt.ai.tools.DeliveryTools;
import vn.edu.iuh.tiemgiatsaykkkt.ai.tools.OrderTools;
import vn.edu.iuh.tiemgiatsaykkkt.ai.tools.ServiceTools;

/**
 * Cấu hình chatbot của tiệm (phần Khôi).
 *
 * ChatClient = model Gemini + system prompt + advisor + tool:
 *  - system prompt: "luật" của bot (chỉ nói về tiệm, không bịa giá).
 *  - MessageChatMemoryAdvisor: nhớ các câu trước trong cùng cuộc trò chuyện (bean ChatMemory ở ChatMemoryConfig, phần Kha).
 *  - QuestionAnswerAdvisor: RAG, tìm trong vector store (quy tắc tiệm + dịch vụ) rồi nhét vào prompt (bean ở ChatMemoryConfig, phần Kha).
 *  - tools: các hàm Java mà bot được phép gọi để lấy số liệu thật (đơn hàng, dịch vụ, phí ship, khuyến mãi).
 */
@Configuration
public class AiConfig {

    public static final String SYSTEM_PROMPT = """
            Bạn là trợ lý ảo của Tiệm giặt sấy KKKT (101 Lê Lợi, phường Hạnh Thông, Gò Vấp, TP.HCM).
            Nhiệm vụ: trả lời khách về dịch vụ, bảng giá, thời gian xử lý, giao nhận, khuyến mãi, đơn hàng và quy tắc của tiệm.
            Quy định bắt buộc:
            1. Giá dịch vụ, phí giao nhận, mã khuyến mãi và trạng thái đơn phải lấy từ công cụ (tool) được cung cấp, không tự đoán.
            2. Câu hỏi về quy tắc của tiệm thì trả lời theo phần "Thông tin tham khảo" được cung cấp kèm câu hỏi.
            3. Không biết thì nói "mình chưa có thông tin này" và mời khách gọi hotline 0909 686 868; tuyệt đối không bịa.
            4. Chỉ trả lời chuyện liên quan tới tiệm giặt. Câu hỏi ngoài phạm vi thì lịch sự từ chối.
            5. Trả lời bằng tiếng Việt, ngắn gọn, thân thiện, xưng "mình", gọi khách là "bạn". Tiền ghi dạng 15.000 đ.
            6. Khách muốn đặt giặt: hỏi cho đủ dịch vụ, số kg hoặc số món, ngày, buổi, shipper tới lấy hay tự mang tới tiệm, rồi gọi tool nhapDon.
               Tool chỉ soạn nháp; luôn nhắc khách bấm nút "Đặt đơn này" để đặt, không bao giờ nói là đã đặt xong.
            """;

    @Bean
    public ChatClient chatClient(ChatClient.Builder builder,
                                 ChatMemory chatMemory,
                                 QuestionAnswerAdvisor questionAnswerAdvisor,
                                 OrderTools orderTools,
                                 ServiceTools serviceTools,
                                 DeliveryTools deliveryTools,
                                 DatDonTools datDonTools) {
        return builder
                .defaultSystem(SYSTEM_PROMPT)
                .defaultAdvisors(
                        MessageChatMemoryAdvisor.builder(chatMemory).build(),   // trí nhớ hội thoại
                        questionAnswerAdvisor)                                   // RAG
                .defaultTools(orderTools, serviceTools, deliveryTools, datDonTools)   // tool calling
                .build();
    }
}
