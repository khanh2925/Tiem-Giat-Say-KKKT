package vn.edu.iuh.tiemgiatsaykkkt.exceptions;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

// Bắt lỗi chung cho mọi controller: trả câu báo tiếng Việt (chuỗi thường), không trả stack trace.
// Service chỉ cần throw IllegalArgumentException("…") là giao diện hiện đúng câu đó.
@RestControllerAdvice
public class GlobalExceptionHandler {

    // Lỗi nghiệp vụ / dữ liệu gửi lên sai -> 400
    @ExceptionHandler({IllegalArgumentException.class, IllegalStateException.class})
    public ResponseEntity<String> badRequest(RuntimeException e) {
        return ResponseEntity.badRequest().body(e.getMessage());
    }

    // Không tìm thấy -> 404 {"message": "..."}
    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<Map<String, String>> notFound(ResourceNotFoundException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", e.getMessage()));
    }

    // Đụng vào dữ liệu không phải của mình (CurrentUser.checkCustomer / checkSelf) -> 403
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<String> forbidden(AccessDeniedException e) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Tài khoản của bạn không có quyền làm việc này.");
    }

    // Xóa bản ghi đang được chỗ khác dùng (khóa ngoại), hoặc trùng dữ liệu duy nhất -> 409
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<String> conflict(DataIntegrityViolationException e) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body("Dữ liệu đang được dùng ở chỗ khác hoặc bị trùng, không lưu/xóa được. Hãy tạm ngưng thay vì xóa.");
    }
}
