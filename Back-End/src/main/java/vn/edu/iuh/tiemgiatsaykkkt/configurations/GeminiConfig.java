package vn.edu.iuh.tiemgiatsaykkkt.configurations;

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
import vn.edu.iuh.tiemgiatsaykkkt.ai.RotatingChatModel;
import vn.edu.iuh.tiemgiatsaykkkt.ai.RotatingEmbeddingModel;

import java.util.Arrays;
import java.util.List;

/**
 * Model Gemini cho chat và embedding, chạy bằng nhiều API key xoay vòng (phần Khánh).
 *
 * Key miễn phí có quota theo phút/ngày. Đặt nhiều key trong Back-End/.env:
 *   GEMINI_API_KEYS=key1,key2,key3
 * Mỗi key có một client riêng; key đang dùng hết quota thì RotatingChatModel / RotatingEmbeddingModel
 * chuyển sang key kế tiếp. Auto-config Gemini của Spring AI đã tắt (spring.autoconfigure.exclude)
 * vì nó chỉ nhận một key.
 */
@Configuration
public class GeminiConfig {

    private final List<Client> clients;

    public GeminiConfig(@Value("${kkkt.gemini.api-keys}") String apiKeys) {
        // Tắt tự gọi lại của thư viện (mặc định chờ rồi thử lại rất lâu khi gặp 429/503):
        // gặp lỗi là báo ngay để đổi sang key khác
        HttpOptions noRetry = HttpOptions.builder()
                .retryOptions(HttpRetryOptions.builder().attempts(1).build())
                .build();
        this.clients = Arrays.stream(apiKeys.split(","))
                .map(String::trim)
                .filter(k -> !k.isEmpty())
                .map(k -> Client.builder().apiKey(k).httpOptions(noRetry).build())
                .toList();
    }

    @Bean
    public ChatModel chatModel(ToolCallingManager toolCallingManager,
                               @Value("${kkkt.gemini.chat-model}") String model,
                               @Value("${kkkt.gemini.temperature}") double temperature,
                               @Value("${kkkt.gemini.thinking-budget}") int thinkingBudget) {
        GoogleGenAiChatOptions options = GoogleGenAiChatOptions.builder()
                .model(model)
                .temperature(temperature)
                .thinkingBudget(thinkingBudget)
                .build();
        List<ChatModel> perKey = clients.stream()
                .map(c -> (ChatModel) GoogleGenAiChatModel.builder()
                        .genAiClient(c)
                        .defaultOptions(options)
                        .toolCallingManager(toolCallingManager)
                        .retryTemplate(noRetryTemplate())
                        .observationRegistry(ObservationRegistry.NOOP)
                        .build())
                .toList();
        return new RotatingChatModel(perKey);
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
        return new RotatingEmbeddingModel(perKey, dimensions);
    }

    private static RetryTemplate noRetryTemplate() {
        return RetryTemplate.builder().maxAttempts(1).build();
    }
}
