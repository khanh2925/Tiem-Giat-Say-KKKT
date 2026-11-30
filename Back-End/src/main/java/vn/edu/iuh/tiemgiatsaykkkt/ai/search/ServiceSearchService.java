package vn.edu.iuh.tiemgiatsaykkkt.ai.search;

import lombok.RequiredArgsConstructor;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.stereotype.Service;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.ServiceRepository;

import java.util.ArrayList;
import java.util.List;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Tìm dịch vụ theo nghĩa bằng vector store (phần Khánh).
 *
 * Câu khách gõ cũng được đổi thành vector, rồi MariaDB so cosine với vector của 56 dịch vụ,
 * trả về 5 dịch vụ gần nghĩa nhất kèm điểm giống (score 0..1).
 */
@Service
@RequiredArgsConstructor
public class ServiceSearchService {

    private final VectorStore vectorStore;
    private final ServiceRepository serviceRepository;

    public List<ServiceSearchResponse> search(String q, int topK) {
        SearchRequest request = SearchRequest.builder()
                .query(q)
                .topK(topK)
                .similarityThreshold(0.4)            // dưới 0.4 coi như không liên quan
                .filterExpression("type == 'service'")   // chỉ lấy document dịch vụ, bỏ qua đoạn quy tắc
                .build();

        List<Document> documents = vectorStore.similaritySearch(request);
        if (documents.isEmpty()) {
            return List.of();
        }
        var servicesById = serviceRepository.findByIdIn(documents.stream()
                        .map(ServiceSearchService::serviceId).distinct().toList()).stream()
                .collect(Collectors.toMap(vn.edu.iuh.tiemgiatsaykkkt.entities.Service::getId, Function.identity()));
        List<ServiceSearchResponse> result = new ArrayList<>();
        for (Document doc : documents) {
            var s = servicesById.get(serviceId(doc));
            if (s == null) {
                continue;
            }
            ServiceSearchResponse item = new ServiceSearchResponse();
            item.setServiceId(s.getId());
            item.setName(s.getName());
            item.setCategory(s.getCategory() == null ? null : s.getCategory().getName());
            item.setPrice(s.getPrice());
            item.setUnit(s.getUnit());
            item.setScore(doc.getScore() == null ? 0 : doc.getScore());
            result.add(item);
        }
        return result;
    }

    private static Long serviceId(Document doc) {
        return Long.valueOf(String.valueOf(doc.getMetadata().get("serviceId")));
    }
}
