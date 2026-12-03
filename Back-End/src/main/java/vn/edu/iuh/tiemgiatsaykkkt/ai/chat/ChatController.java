package vn.edu.iuh.tiemgiatsaykkkt.ai.chat;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.edu.iuh.tiemgiatsaykkkt.security.CurrentUser;

// Chatbot (phần Khôi): POST /api/chat  body {message, sessionId}
@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;
    private final CurrentUser me;   // người đang đăng nhập: tool tra đơn chỉ trả đơn của chính khách này

    @PostMapping
    public ResponseEntity<?> chat(@RequestBody ChatRequest request) {
        if (request.getMessage() == null || request.getMessage().trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Thiếu message");
        }
        return ResponseEntity.ok(chatService.chat(request, me.customerIdOrNull()));
    }
}
