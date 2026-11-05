package vn.edu.iuh.tiemgiatsaykkkt.ai.gemini;

import org.springframework.ai.document.Document;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.embedding.EmbeddingRequest;
import org.springframework.ai.embedding.EmbeddingResponse;

import java.util.List;

// EmbeddingModel Gemini dùng nhiều key (vector store + tìm theo nghĩa + RAG đều gọi qua đây)
public class RotatingEmbeddingModel implements EmbeddingModel {

    private final GeminiKeyRotator<EmbeddingModel> models;
    private final int dimensions;

    public RotatingEmbeddingModel(List<EmbeddingModel> perKeyModels, List<String> labels, int dimensions) {
        this.models = new GeminiKeyRotator<>("embedding", perKeyModels, labels);
        this.dimensions = dimensions;
    }

    @Override
    public EmbeddingResponse call(EmbeddingRequest request) {
        return models.call(m -> m.call(request));
    }

    @Override
    public float[] embed(Document document) {
        return models.call(m -> m.embed(document));
    }

    @Override
    public int dimensions() {
        return dimensions;   // biết trước 768, khỏi tốn một lần gọi API để dò
    }
}
