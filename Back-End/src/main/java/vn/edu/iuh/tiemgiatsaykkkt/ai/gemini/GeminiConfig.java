package vn.edu.iuh.tiemgiatsaykkkt.ai.gemini;

import com.google.genai.Client;
import com.google.genai.types.HttpOptions;
import com.google.genai.types.HttpRetryOptions;
import io.micrometer.observation.ObservationRegistry;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.google.genai.GoogleGenAiChatModel;
import org.springframework.ai.google.genai.GoogleGenAiChatOptions;
import org.springframework.ai.google.genai.GoogleGenAiEmbeddingConnectionDetails;
import org.springframework.ai.google.genai.text.GoogleGenAiTextEmbeddingModel;
import org.springframework.ai.google.genai.text.GoogleGenAiTextEmbeddingOptions;
import org.springframework.ai.model.tool.ToolCallingManager;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.retry.support.RetryTemplate;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * Model Gemini cho chat và embedding, chạy bằng nhiều API key xoay vòng (phần Khánh).
 *
 * Key miễn phí có quota theo ngày cho TỪNG model (gemini-3.5-flash chỉ 20 request/ngày/key).
 * Đặt nhiều key trong Back-End/.env:
 *   GEMINI_API_KEYS=key1,key2,key3
 * Mỗi key có một client riêng; key đang dùng hết quota thì RotatingChatModel / RotatingEmbeddingModel
 * chuyển sang key kế tiếp, hết cả các key thì chuyển sang model dự phòng (kkkt.gemini.chat-models).
 * Auto-config Gemini của Spring AI đã tắt (spring.autoconfigure.exclude) vì nó chỉ nhận một key.
 */
@Configuration
public class GeminiConfig {

    private final List<Client> clients;

    public GeminiConfig(@Value("${kkkt.gemini.api-keys}") String apiKeys) {
        // Tắt tự gọi lại của thư viện (mặc định chờ rồi thử lại rất lâu khi gặp 429/503):
        // gặp lỗi là báo ngay để đổi sang key khác. timeout: một lần gọi treo quá 15 giây cũng đổi key
        HttpOptions noRetry = HttpOptions.builder()
                .retryOptions(HttpRetryOptions.builder().attempts(1).build())
                .timeout(15_000)
                .build();
        this.clients = Arrays.stream(apiKeys.split(","))
                .map(String::trim)
                .filter(k -> !k.isEmpty())
                .map(k -> Client.builder().apiKey(k).httpOptions(noRetry).build())
                .toList();
    }

    /**
     * kkkt.gemini.chat-models: các model theo thứ tự ưu tiên, mỗi model có quota ngày riêng.
     * Dạng "tên" hoặc "tên:thinkingBudget" (0 = tắt bước suy nghĩ; model lite không nhận tham số này nên bỏ trống).
     * Thứ tự gọi: model 1 qua hết các key, rồi mới tới model 2...
     */
    @Bean
    public ChatModel chatModel(ToolCallingManager toolCallingManager,
                               @Value("${kkkt.gemini.chat-models}") String models,
                               @Value("${kkkt.gemini.temperature}") double temperature) {
        List<ChatModel> perKey = new ArrayList<>();
        List<String> labels = new ArrayList<>();
        for (String spec : models.split(",")) {
            String[] parts = spec.trim().split(":");
            GoogleGenAiChatOptions.Builder options = GoogleGenAiChatOptions.builder()
                    .model(parts[0])
                    .temperature(temperature);
            if (parts.length > 1) {
                options.thinkingBudget(Integer.parseInt(parts[1]));
            }
            GoogleGenAiChatOptions built = options.build();
            for (int i = 0; i < clients.size(); i++) {
                perKey.add(GoogleGenAiChatModel.builder()
                        .genAiClient(clients.get(i))
                        .defaultOptions(built)
                        .toolCallingManager(toolCallingManager)
                        .retryTemplate(noRetryTemplate())
                        .observationRegistry(ObservationRegistry.NOOP)
                        .build());
                labels.add(parts[0] + " key #" + (i + 1));
            }
        }
        return new RotatingChatModel(perKey, labels, GoogleGenAiChatOptions.builder().temperature(temperature).build());
    }

    @Bean
    public EmbeddingModel embeddingModel(@Value("${kkkt.gemini.embedding-model}") String model,
                                         @Value("${kkkt.gemini.embedding-dimensions}") int dimensions) {
        GoogleGenAiTextEmbeddingOptions options = GoogleGenAiTextEmbeddingOptions.builder()
                .model(model)
                .dimensions(dimensions)
                .build();
        List<EmbeddingModel> perKey = clients.stream()
                .map(c -> (EmbeddingModel) new GoogleGenAiTextEmbeddingModel(
                        GoogleGenAiEmbeddingConnectionDetails.builder().genAiClient(c).build(),
                        options, noRetryTemplate()))
                .toList();
        List<String> labels = new ArrayList<>();
        for (int i = 0; i < clients.size(); i++) {
            labels.add(model + " key #" + (i + 1));
        }
        return new RotatingEmbeddingModel(perKey, labels, dimensions);
    }

    private static RetryTemplate noRetryTemplate() {
        return RetryTemplate.builder().maxAttempts(1).build();
    }
}
