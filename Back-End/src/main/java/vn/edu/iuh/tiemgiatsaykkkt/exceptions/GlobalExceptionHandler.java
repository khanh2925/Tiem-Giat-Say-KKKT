package vn.edu.iuh.tiemgiatsaykkkt.exceptions;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;
import java.util.stream.Collectors;

// Bắt lỗi chung cho mọi controller: trả JSON {"message": "..."} tiếng Việt, không trả stack trace.
@RestControllerAdvice
public class GlobalExceptionHandler {

    // Lỗi validate (@Valid trên DTO) -> 400
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> validationError(MethodArgumentNotValidException e) {
        String msg = e.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getDefaultMessage())
                .filter(m -> m != null && !m.isBlank())
                .collect(Collectors.joining("; "));
        if (msg.isBlank()) {
            msg = "Dữ liệu gửi lên không hợp lệ";
        }
        return ResponseEntity.badRequest().body(Map.of("message", msg));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> unreadableRequest() {
        return ResponseEntity.badRequest().body(Map.of("message",
                "Nội dung yêu cầu bị thiếu hoặc dữ liệu JSON không đúng định dạng hoặc kiểu"));
    }

    // Lỗi nghiệp vụ / dữ liệu gửi lên sai -> 400
    @ExceptionHandler({IllegalArgumentException.class, IllegalStateException.class})
    public ResponseEntity<Map<String, String>> badRequest(RuntimeException e) {
        String msg = e.getMessage() != null ? e.getMessage() : "Yêu cầu không hợp lệ";
        return ResponseEntity.badRequest().body(Map.of("message", msg));
    }

    // Không tìm thấy -> 404 {"message": "..."}
    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<Map<String, String>> notFound(ResourceNotFoundException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", e.getMessage()));
    }

    // Đụng vào dữ liệu không phải của mình (CurrentUser.checkCustomer / checkSelf) -> 403
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<Map<String, String>> forbidden(AccessDeniedException e) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(Map.of("message", "Tài khoản của bạn không có quyền làm việc này."));
    }

    // Xóa bản ghi đang được chỗ khác dùng (khóa ngoại), hoặc trùng dữ liệu duy nhất -> 409
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> conflict(DataIntegrityViolationException e) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("message", "Dữ liệu đang được dùng ở chỗ khác hoặc bị trùng, không lưu/xóa được. Hãy tạm ngưng thay vì xóa."));
    }
}
