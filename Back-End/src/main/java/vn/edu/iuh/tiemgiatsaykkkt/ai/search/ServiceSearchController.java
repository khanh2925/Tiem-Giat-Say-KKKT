package vn.edu.iuh.tiemgiatsaykkkt.ai.search;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Tìm dịch vụ theo nghĩa (phần Khánh): GET /api/services/search?q=áo dính mực
@RestController
@RequestMapping("/api/services")
@RequiredArgsConstructor
public class ServiceSearchController {

    private final ServiceSearchService serviceSearchService;

    @GetMapping("/search")
    public ResponseEntity<List<ServiceSearchResponse>> search(@RequestParam String q,
                                                              @RequestParam(defaultValue = "5") int topK) {
        if (q == null || q.trim().isEmpty()) {
            return ResponseEntity.badRequest().build();
        }
        return ResponseEntity.ok(serviceSearchService.search(q.trim(), Math.max(1, Math.min(topK, 20))));   // chặn trần để không bị gọi quá nặng
    }
}
