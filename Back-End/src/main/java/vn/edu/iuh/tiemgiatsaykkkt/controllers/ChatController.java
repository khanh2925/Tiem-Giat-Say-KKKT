package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.ChatRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ChatResponse;
import vn.edu.iuh.tiemgiatsaykkkt.services.ChatService;

// Chatbot (phần Khánh): POST /api/chat  body {message, sessionId, customerId}
@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @PostMapping
    public ResponseEntity<?> chat(@RequestBody ChatRequest request) {
        if (request.getMessage() == null || request.getMessage().trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Thiếu message");
        }
        return ResponseEntity.ok(chatService.chat(request));
    }
}
