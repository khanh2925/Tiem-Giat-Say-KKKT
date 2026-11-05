package vn.edu.iuh.tiemgiatsaykkkt.ai.rag;

import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Nạp quy tắc của tiệm vào vector database để chatbot trả lời đúng (RAG, phần Kha).
 *
 * File resources/ai/quy-tac-tiem.md được cắt theo từng mục "## ": mỗi mục -> 1 Document (id "rule-n").
 * Khi khách hỏi "giao hụt 2 lần thì sao", QuestionAnswerAdvisor tìm ra đúng đoạn "Giao không thành công"
 * và dán vào prompt, Gemini trả lời theo đó thay vì bịa.
 */
@Component
public class RuleVectorLoader implements ApplicationRunner {

    private final VectorStore vectorStore;

    public RuleVectorLoader(VectorStore vectorStore) {
        this.vectorStore = vectorStore;
    }

    @Override
    public void run(ApplicationArguments args) throws Exception {
        List<String> titles = new ArrayList<>();
        List<StringBuilder> bodies = new ArrayList<>();

        ClassPathResource file = new ClassPathResource("ai/quy-tac-tiem.md");
        BufferedReader reader = new BufferedReader(new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8));
        String line;
        while ((line = reader.readLine()) != null) {
            if (line.startsWith("## ")) {                 // gặp tiêu đề mục -> bắt đầu đoạn mới
                titles.add(line.substring(3).trim());
                bodies.add(new StringBuilder());
            } else if (!bodies.isEmpty() && !line.startsWith("#")) {
                bodies.get(bodies.size() - 1).append(line).append("\n");
            }
        }
        reader.close();

        List<String> ids = new ArrayList<>();
        List<Document> documents = new ArrayList<>();
        for (int i = 0; i < titles.size(); i++) {
            // MariaDB bắt id là UUID: sinh UUID cố định từ "rule-<n>"
            String id = UUID.nameUUIDFromBytes(("rule-" + i).getBytes(StandardCharsets.UTF_8)).toString();
            ids.add(id);
            String text = titles.get(i) + ". " + bodies.get(i).toString().trim();

            Map<String, Object> metadata = new HashMap<>();
            metadata.put("type", "rule");
            metadata.put("title", titles.get(i));
            documents.add(new Document(id, text, metadata));
        }

        vectorStore.delete(ids);      // xoá bản cũ để chạy lại không nhân đôi
        vectorStore.add(documents);
        System.out.println("[AI] Đã nạp " + documents.size() + " đoạn quy tắc vào vector store.");
    }
}
