package vn.edu.iuh.tiemgiatsaykkkt.ai.gemini;

import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.prompt.ChatOptions;
import org.springframework.ai.chat.prompt.Prompt;

import java.util.List;

// ChatModel Gemini dùng nhiều key / model: hết quota cái này thì gọi lại cả câu hỏi bằng cái kế tiếp
public class RotatingChatModel implements ChatModel {

    private final GeminiKeyRotator<ChatModel> models;
    private final ChatOptions sharedOptions;

    // sharedOptions: chỉ những tuỳ chọn chung (temperature), KHÔNG có tên model
    public RotatingChatModel(List<ChatModel> perKeyModels, List<String> labels, ChatOptions sharedOptions) {
        this.models = new GeminiKeyRotator<>("chat", perKeyModels, labels);
        this.sharedOptions = sharedOptions;
    }

    @Override
    public ChatResponse call(Prompt prompt) {
        return models.call(m -> m.call(prompt));
    }

    // ChatClient chép options này vào mọi prompt, và options của prompt đè lên options của từng model.
    // Nếu trả options có tên model (của model đầu) thì model dự phòng cũng bị gọi thành model đầu.
    @Override
    public ChatOptions getDefaultOptions() {
        return sharedOptions.copy();
    }
}
