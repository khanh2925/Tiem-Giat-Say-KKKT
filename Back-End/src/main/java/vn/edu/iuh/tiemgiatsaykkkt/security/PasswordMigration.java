package vn.edu.iuh.tiemgiatsaykkkt.security;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.entities.User;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.UserRepository;

import java.util.List;

// Chạy 1 lần mỗi khi bật app: tài khoản nào còn mật khẩu dạng chữ thường (DB cũ, dữ liệu mẫu gõ tay) thì băm lại.
// Đã băm hết rồi thì không làm gì.
@Slf4j
@Component
@RequiredArgsConstructor
public class PasswordMigration implements CommandLineRunner {
    private final UserRepository userRepository;

    @Override
    @Transactional
    public void run(String... args) {
        List<User> plain = userRepository.findAll().stream()
                .filter(u -> u.getPassword() != null && !Passwords.isHash(u.getPassword())).toList();
        plain.forEach(u -> u.setPassword(Passwords.hash(u.getPassword())));
        userRepository.saveAll(plain);
        if (!plain.isEmpty()) log.info("Đã băm mật khẩu cho {} tài khoản cũ", plain.size());
    }
}
