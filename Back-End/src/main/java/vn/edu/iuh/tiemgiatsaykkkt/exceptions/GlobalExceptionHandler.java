package vn.edu.iuh.tiemgiatsaykkkt.exceptions;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Locale;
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
        Throwable root = e.getMostSpecificCause();
        String msg = (root != null && root.getMessage() != null ? root.getMessage() : "")
                .toLowerCase(Locale.ROOT);
        if (msg.contains("uk_user_email") || (msg.contains("duplicate") && msg.contains("email"))) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body("Email đã được sử dụng");
        }
        if (msg.contains("uk_user_phone") || (msg.contains("duplicate") && msg.contains("phone_number"))) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body("Số điện thoại đã được sử dụng");
        }
        if (msg.contains("uk_cart_detail_cart_service") || (msg.contains("duplicate") && msg.contains("cart_detail"))) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body("Dịch vụ này đang được cập nhật trong giỏ, vui lòng thử lại.");
        }
        if (msg.contains("uk_cart_customer")) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body("Giỏ dịch vụ đang được khởi tạo, vui lòng thử lại.");
        }
        if (msg.contains("uk_role_name")) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body("Tên vai trò đã tồn tại.");
        }
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body("Dữ liệu đang được dùng ở chỗ khác hoặc bị trùng, không lưu/xóa được. Hãy tạm ngưng thay vì xóa.");
    }
}
