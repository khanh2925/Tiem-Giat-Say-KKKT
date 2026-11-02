package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ServiceSearchResponse;
import vn.edu.iuh.tiemgiatsaykkkt.services.ServiceSearchService;

import java.util.List;

// Tìm dịch vụ theo nghĩa (phần Khôi): GET /api/services/search?q=áo dính mực
@RestController
@RequestMapping("/api/services")
public class ServiceSearchController {

    private final ServiceSearchService serviceSearchService;

    public ServiceSearchController(ServiceSearchService serviceSearchService) {
        this.serviceSearchService = serviceSearchService;
    }

    @GetMapping("/search")
    public ResponseEntity<List<ServiceSearchResponse>> search(@RequestParam String q,
                                                              @RequestParam(defaultValue = "5") int topK) {
        if (q == null || q.trim().isEmpty()) {
            return ResponseEntity.badRequest().build();
        }
        return ResponseEntity.ok(serviceSearchService.search(q.trim(), topK));
    }
}
