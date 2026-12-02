package vn.edu.iuh.tiemgiatsaykkkt.exceptions;

import org.junit.jupiter.api.Test;
import org.springframework.dao.CannotAcquireLockException;
import org.springframework.dao.DataAccessException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;

class GlobalExceptionHandlerTest {
    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void mapsDuplicateEmailConstraintToClearMessage() {
        DataIntegrityViolationException ex = new DataIntegrityViolationException(
                "could not execute statement",
                new RuntimeException("Duplicate entry 'a@b.com' for key 'uk_user_email'")
        );
        ResponseEntity<Map<String, String>> res = handler.conflict(ex);
        assertEquals(HttpStatus.CONFLICT, res.getStatusCode());
        assertEquals("Email đã được sử dụng", res.getBody().get("message"));
    }

    @Test
    void mapsDuplicatePhoneConstraintToClearMessage() {
        DataIntegrityViolationException ex = new DataIntegrityViolationException(
                "could not execute statement",
                new RuntimeException("Duplicate entry '0901000001' for key 'uk_user_phone'")
        );
        ResponseEntity<Map<String, String>> res = handler.conflict(ex);
        assertEquals(HttpStatus.CONFLICT, res.getStatusCode());
        assertEquals("Số điện thoại đã được sử dụng", res.getBody().get("message"));
    }

    @Test
    void mapsDuplicateCartDetailConstraintToClearMessage() {
        DataIntegrityViolationException ex = new DataIntegrityViolationException(
                "could not execute statement",
                new RuntimeException("Duplicate entry '1-2' for key 'uk_cart_detail_cart_service'")
        );
        ResponseEntity<Map<String, String>> res = handler.conflict(ex);
        assertEquals(HttpStatus.CONFLICT, res.getStatusCode());
        assertEquals("Dịch vụ này đang được cập nhật trong giỏ, vui lòng thử lại.", res.getBody().get("message"));
    }

    @Test
    void mapsDuplicateCartConstraintToClearMessage() {
        DataIntegrityViolationException ex = new DataIntegrityViolationException(
                "could not execute statement",
                new RuntimeException("Duplicate entry '1' for key 'uk_cart_customer'")
        );
        ResponseEntity<Map<String, String>> res = handler.conflict(ex);
        assertEquals(HttpStatus.CONFLICT, res.getStatusCode());
        assertEquals("Giỏ dịch vụ đang được khởi tạo, vui lòng thử lại.", res.getBody().get("message"));
    }

    @Test
    void mapsDuplicateRoleConstraintToClearMessage() {
        DataIntegrityViolationException ex = new DataIntegrityViolationException(
                "could not execute statement",
                new RuntimeException("Duplicate entry 'STAFF' for key 'uk_role_name'")
        );
        ResponseEntity<Map<String, String>> res = handler.conflict(ex);
        assertEquals(HttpStatus.CONFLICT, res.getStatusCode());
        assertEquals("Tên vai trò đã tồn tại.", res.getBody().get("message"));
    }

    @Test
    void mapsDataTooLongToBadRequest() {
        DataIntegrityViolationException ex = new DataIntegrityViolationException(
                "could not execute statement",
                new RuntimeException("Data too long for column 'comment' at row 1")
        );
        ResponseEntity<Map<String, String>> res = handler.conflict(ex);
        assertEquals(HttpStatus.BAD_REQUEST, res.getStatusCode());
        assertEquals("Nội dung hoặc ảnh quá dài", res.getBody().get("message"));
    }

    @Test
    void mapsNonIntegrityDataAccessExceptionWithDataTooLongToBadRequest() {
        DataAccessException ex = new DataAccessException(
                "could not execute statement",
                new RuntimeException("Data too long for column 'name' at row 1")
        ) {};
        ResponseEntity<Map<String, String>> res = handler.conflict(ex);
        assertEquals(HttpStatus.BAD_REQUEST, res.getStatusCode());
        assertEquals("Nội dung hoặc ảnh quá dài", res.getBody().get("message"));
    }

    @Test
    void mapsCannotAcquireLockToConflict() {
        ResponseEntity<Map<String, String>> res = handler.lockConflict();
        assertEquals(HttpStatus.CONFLICT, res.getStatusCode());
        assertEquals("Đơn đang được xử lý, tải lại trang", res.getBody().get("message"));
    }

    @Test
    void mapsInvalidRequestParamToBadRequest() {
        ResponseEntity<Map<String, String>> res = handler.invalidParam();
        assertEquals(HttpStatus.BAD_REQUEST, res.getStatusCode());
        assertEquals("Tham số không hợp lệ", res.getBody().get("message"));
    }
}
