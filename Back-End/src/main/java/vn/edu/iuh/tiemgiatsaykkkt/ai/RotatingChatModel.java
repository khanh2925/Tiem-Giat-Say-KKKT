package vn.edu.iuh.tiemgiatsaykkkt.ai;

import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.prompt.ChatOptions;
import org.springframework.ai.chat.prompt.Prompt;

import java.util.List;

// ChatModel Gemini dùng nhiều key: hết quota key này thì gọi lại cả câu hỏi bằng key kế tiếp
public class RotatingChatModel implements ChatModel {

    private final GeminiKeyRotator<ChatModel> models;

    public RotatingChatModel(List<ChatModel> perKeyModels) {
        this.models = new GeminiKeyRotator<>("chat", perKeyModels);
    }

    @Override
    public ChatResponse call(Prompt prompt) {
        return models.call(m -> m.call(prompt));
    }

    @Override
    public ChatOptions getDefaultOptions() {
        return models.first().getDefaultOptions();
    }
}
