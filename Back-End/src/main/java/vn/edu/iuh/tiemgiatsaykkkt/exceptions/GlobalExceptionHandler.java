package vn.edu.iuh.tiemgiatsaykkkt.exceptions;

import org.springframework.dao.CannotAcquireLockException;
import org.springframework.dao.DataAccessException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.Locale;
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

    @ExceptionHandler({MethodArgumentTypeMismatchException.class, MissingServletRequestParameterException.class})
    public ResponseEntity<Map<String, String>> invalidParam() {
        return ResponseEntity.badRequest().body(Map.of("message", "Tham số không hợp lệ"));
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

    @ExceptionHandler(CannotAcquireLockException.class)
    public ResponseEntity<Map<String, String>> lockConflict() {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("message", "Đơn đang được xử lý, tải lại trang"));
    }

    // Xóa bản ghi đang được chỗ khác dùng (khóa ngoại), hoặc trùng dữ liệu duy nhất -> 409
    @ExceptionHandler(DataAccessException.class)
    public ResponseEntity<Map<String, String>> conflict(DataAccessException e) {
        Throwable root = e.getMostSpecificCause();
        String msg = (root != null && root.getMessage() != null ? root.getMessage() : "")
                .toLowerCase(Locale.ROOT);
        if (msg.contains("data too long")) {
            return ResponseEntity.badRequest().body(Map.of("message", "Nội dung hoặc ảnh quá dài"));
        }
        if (msg.contains("uk_user_email") || (msg.contains("duplicate") && msg.contains("email"))) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "Email đã được sử dụng"));
        }
        if (msg.contains("uk_user_phone") || (msg.contains("duplicate") && msg.contains("phone_number"))) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "Số điện thoại đã được sử dụng"));
        }
        if (msg.contains("uk_cart_detail_cart_service") || (msg.contains("duplicate") && msg.contains("cart_detail"))) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "Dịch vụ này đang được cập nhật trong giỏ, vui lòng thử lại."));
        }
        if (msg.contains("uk_cart_customer")) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "Giỏ dịch vụ đang được khởi tạo, vui lòng thử lại."));
        }
        if (msg.contains("uk_role_name")) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "Tên vai trò đã tồn tại."));
        }
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("message", "Dữ liệu đang được dùng ở chỗ khác hoặc bị trùng, không lưu/xóa được. Hãy tạm ngưng thay vì xóa."));
    }
}
