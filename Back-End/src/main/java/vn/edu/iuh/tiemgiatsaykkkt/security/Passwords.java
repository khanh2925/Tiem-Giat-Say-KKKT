package vn.edu.iuh.tiemgiatsaykkkt.security;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

// Băm mật khẩu bằng BCrypt (DB không lưu mật khẩu dạng chữ thường).
// User tự băm trước khi lưu (@PrePersist/@PreUpdate), nên các service cứ setPassword(mật khẩu gõ vào) như cũ.
public final class Passwords {
    private static final BCryptPasswordEncoder BCRYPT = new BCryptPasswordEncoder();

    private Passwords() {
    }

    // Chuỗi đã là mã BCrypt chưa ($2a$ / $2b$ / $2y$ + 56 ký tự)
    public static boolean isHash(String s) {
        return s != null && s.matches("\\$2[aby]\\$\\d\\d\\$.{53}");
    }

    public static String hash(String raw) {
        return BCRYPT.encode(raw);
    }

    // So mật khẩu gõ vào với mật khẩu đã lưu. Bản ghi cũ chưa kịp băm (trước khi có PasswordMigration) thì so thẳng
    public static boolean matches(String raw, String stored) {
        if (raw == null || stored == null) return false;
        return isHash(stored) ? BCRYPT.matches(raw, stored) : raw.equals(stored);
    }
}
