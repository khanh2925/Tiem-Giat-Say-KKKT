package vn.edu.iuh.tiemgiatsaykkkt.security;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class PasswordsTest {

    @Test
    void hashDungMatKhauThiKhop() {
        String h = Passwords.hash("123456");
        assertTrue(Passwords.isHash(h));
        assertNotEquals("123456", h);                 // DB không còn mật khẩu chữ thường
        assertTrue(Passwords.matches("123456", h));
        assertFalse(Passwords.matches("1234567", h));
    }

    @Test
    void moiLanBamRaMaKhacNhau() {
        assertNotEquals(Passwords.hash("123456"), Passwords.hash("123456"));   // có muối (salt) ngẫu nhiên
    }

    @Test
    void banGhiCuChuaBamVanDangNhapDuoc() {
        assertFalse(Passwords.isHash("123456"));
        assertTrue(Passwords.matches("123456", "123456"));
        assertFalse(Passwords.matches(null, "123456"));
    }
}
