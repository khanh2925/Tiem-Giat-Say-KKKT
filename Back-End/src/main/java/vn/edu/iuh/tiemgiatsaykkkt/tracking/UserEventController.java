package vn.edu.iuh.tiemgiatsaykkkt.tracking;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.security.CurrentUser;

import java.util.HashMap;
import java.util.Map;

// User tracking + gợi ý (phần Thanh)
//   POST /api/events                      Front-End gửi khi khách xem dịch vụ
//   GET  /api/recommendations?customerId= top dịch vụ 7 ngày + câu gợi ý AI
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class UserEventController {

    private final UserEventService userEventService;
    private final CurrentUser me;   // người đang đăng nhập (kiểm dữ liệu của mình)

    @PostMapping("/events")
    public ResponseEntity<?> record(@RequestBody UserEventRequest request) {
        if (request.getServiceId() == null) {
            return ResponseEntity.badRequest().body("Thiếu serviceId");
        }
        // Trình duyệt chỉ báo được "xem dịch vụ"; thêm giỏ / đặt đơn do máy chủ tự ghi. Mã khách lấy từ phiên, không tin body
        UserEvent saved = userEventService.record(EventType.VIEW_SERVICE, request.getServiceId(), me.customerIdOrNull(), request.getSessionId());

        Map<String, Object> body = new HashMap<>();   // không trả entity để khỏi lặp JSON
        body.put("id", saved.getId());
        body.put("eventType", saved.getEventType());
        body.put("serviceId", saved.getServiceId());
        body.put("createdAt", saved.getCreatedAt());
        return ResponseEntity.status(HttpStatus.CREATED).body(body);
    }

    @GetMapping("/recommendations")
    public ResponseEntity<RecommendationResponse> recommend(@RequestParam(required = false) Long customerId) {
        // Gợi ý theo lịch sử của chính khách đang đăng nhập; customerId gửi lên khác người đăng nhập thì bỏ qua
        Long mine = me.customerIdOrNull();
        return ResponseEntity.ok(userEventService.recommend(mine != null && mine.equals(customerId) ? mine : null));
    }
}
