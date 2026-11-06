package vn.edu.iuh.tiemgiatsaykkkt.ai.search;

import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.ServiceRepository;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Nạp 56 dịch vụ vào vector database lúc app khởi động (phần Khánh).
 *
 * Mỗi dịch vụ -> 1 Document gồm 1 đoạn chữ mô tả + metadata (serviceId, type=service).
 * vectorStore.add() tự gọi embedding model của Gemini để đổi đoạn chữ thành vector 768 số
 * rồi INSERT vào bảng vector_store của MariaDB. Sau đó khách gõ "áo dính mực" vẫn tìm ra "Tẩy đồ"
 * vì so bằng nghĩa (cosine similarity), không so bằng chữ.
 *
 * Document có id cố định (UUID sinh từ "svc-<id>") nên chạy app nhiều lần không bị nhân đôi: xoá rồi nạp lại.
 */
@Component
public class ServiceVectorLoader implements ApplicationRunner {

    private final ServiceRepository serviceRepository;
    private final VectorStore vectorStore;
    private final JdbcTemplate jdbcTemplate;

    public ServiceVectorLoader(ServiceRepository serviceRepository, VectorStore vectorStore, JdbcTemplate jdbcTemplate) {
        this.serviceRepository = serviceRepository;
        this.vectorStore = vectorStore;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(ApplicationArguments args) {
        List<vn.edu.iuh.tiemgiatsaykkkt.entities.Service> services = serviceRepository.findAll();
        long activeCount = services.stream().filter(s -> Boolean.TRUE.equals(s.getIsActive())).count();
        if (activeCount == 0) {
            return;
        }

        try {
            Integer existing = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM vector_store WHERE JSON_VALUE(metadata, '$.type') = 'service'",
                    Integer.class
            );
            if (existing != null && existing == activeCount) {
                System.out.println("[AI] Vector store đã có sẵn " + existing + " dịch vụ, bỏ qua nạp lại.");
                return;
            }
        } catch (Exception ignored) {
            // Chưa có bảng vector_store hoặc DB trống -> tiếp tục nạp bình thường
        }
        List<String> oldIds = new ArrayList<>();
        List<Document> documents = new ArrayList<>();

        for (vn.edu.iuh.tiemgiatsaykkkt.entities.Service s : services) {
            if (s.getIsActive() == null || !s.getIsActive()) {
                continue;   // dịch vụ tạm ngưng thì không cho tìm thấy
            }
            // MariaDB bắt id là UUID: sinh UUID cố định từ "svc-<id>" để chạy lại vẫn ra cùng id
            String id = UUID.nameUUIDFromBytes(("svc-" + s.getId()).getBytes(StandardCharsets.UTF_8)).toString();
            oldIds.add(id);

            String text = "Dịch vụ: " + s.getName()
                    + ". Nhóm: " + (s.getCategory() == null ? "khác" : s.getCategory().getName())
                    + ". Mô tả: " + (s.getDescription() == null ? "" : s.getDescription())
                    + ". Giá " + String.format("%,.0f", s.getPrice()) + " đ mỗi " + donVi(s.getUnit()) + ".";

            Map<String, Object> metadata = new HashMap<>();
            metadata.put("type", "service");
            metadata.put("serviceId", s.getId());
            metadata.put("name", s.getName());

            documents.add(new Document(id, text, metadata));
        }

        vectorStore.delete(oldIds);      // xoá bản cũ (nếu có) để không nhân đôi
        vectorStore.add(documents);      // gọi embedding + lưu MariaDB
        System.out.println("[AI] Đã nạp " + documents.size() + " dịch vụ vào vector store.");
    }

    private String donVi(String unit) {
        if (unit == null) return "lần";
        switch (unit.toUpperCase()) {
            case "KG": return "kg";
            case "ITEM": return "món";
            default: return unit.toLowerCase();
        }
    }
}
