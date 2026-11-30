package vn.edu.iuh.tiemgiatsaykkkt.exceptions;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import static org.junit.jupiter.api.Assertions.assertEquals;

class GlobalExceptionHandlerTest {
    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void mapsDuplicateEmailConstraintToClearMessage() {
        DataIntegrityViolationException ex = new DataIntegrityViolationException(
                "could not execute statement",
                new RuntimeException("Duplicate entry 'a@b.com' for key 'uk_user_email'")
        );
        ResponseEntity<String> res = handler.conflict(ex);
        assertEquals(HttpStatus.CONFLICT, res.getStatusCode());
        assertEquals("Email đã được sử dụng", res.getBody());
    }

    @Test
    void mapsDuplicatePhoneConstraintToClearMessage() {
        DataIntegrityViolationException ex = new DataIntegrityViolationException(
                "could not execute statement",
                new RuntimeException("Duplicate entry '0901000001' for key 'uk_user_phone'")
        );
        ResponseEntity<String> res = handler.conflict(ex);
        assertEquals(HttpStatus.CONFLICT, res.getStatusCode());
        assertEquals("Số điện thoại đã được sử dụng", res.getBody());
    }

    @Test
    void mapsDuplicateCartDetailConstraintToClearMessage() {
        DataIntegrityViolationException ex = new DataIntegrityViolationException(
                "could not execute statement",
                new RuntimeException("Duplicate entry '1-2' for key 'uk_cart_detail_cart_service'")
        );
        ResponseEntity<String> res = handler.conflict(ex);
        assertEquals(HttpStatus.CONFLICT, res.getStatusCode());
        assertEquals("Dịch vụ này đang được cập nhật trong giỏ, vui lòng thử lại.", res.getBody());
    }
}
