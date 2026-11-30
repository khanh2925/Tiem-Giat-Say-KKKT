package vn.edu.iuh.tiemgiatsaykkkt.ai.chat;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.edu.iuh.tiemgiatsaykkkt.security.CurrentUser;

// Chatbot (phần Khôi): POST /api/chat  body {message, sessionId, customerId}
@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;
    private final CurrentUser me;   // người đang đăng nhập (kiểm dữ liệu của mình)

    @PostMapping
    public ResponseEntity<?> chat(@RequestBody ChatRequest request) {
        if (request.getMessage() == null || request.getMessage().trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Thiếu message");
        }
        request.setCustomerId(me.customerIdOrNull());   // không tin customerId gửi lên: tool "đơn của tôi" chỉ đọc đơn của người đang đăng nhập
        return ResponseEntity.ok(chatService.chat(request));
    }
}
