package vn.edu.iuh.tiemgiatsaykkkt.tracking;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

// User tracking + gợi ý (phần Thanh)
//   POST /api/events                      Front-End gửi khi khách xem dịch vụ
//   GET  /api/recommendations?customerId= top dịch vụ 7 ngày + câu gợi ý AI
@RestController
@RequestMapping("/api")
public class UserEventController {

    private final UserEventService userEventService;

    public UserEventController(UserEventService userEventService) {
        this.userEventService = userEventService;
    }

    @PostMapping("/events")
    public ResponseEntity<?> record(@RequestBody UserEventRequest request) {
        if (request.getServiceId() == null) {
            return ResponseEntity.badRequest().body("Thiếu serviceId");
        }
        EventType type = request.getEventType() == null ? EventType.VIEW_SERVICE : request.getEventType();
        UserEvent saved = userEventService.record(type, request.getServiceId(), request.getCustomerId(), request.getSessionId());

        Map<String, Object> body = new HashMap<>();   // không trả entity để khỏi lặp JSON
        body.put("id", saved.getId());
        body.put("eventType", saved.getEventType());
        body.put("serviceId", saved.getService().getId());
        body.put("createdAt", saved.getCreatedAt());
        return ResponseEntity.status(HttpStatus.CREATED).body(body);
    }

    @GetMapping("/recommendations")
    public ResponseEntity<RecommendationResponse> recommend(@RequestParam(required = false) Long customerId) {
        return ResponseEntity.ok(userEventService.recommend(customerId));
    }
}
