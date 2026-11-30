package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import vn.edu.iuh.tiemgiatsaykkkt.security.Passwords;

import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Inheritance(strategy = InheritanceType.JOINED)
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String email;
    private String password;
    @Column(nullable = false, unique = true, length = 20)
    private String phoneNumber;
    private String name;
    private LocalDate dateOfBirth;
    private Boolean active;

    // Mật khẩu luôn được băm BCrypt trước khi ghi DB (service chỉ cần setPassword mật khẩu gõ vào)
    @PrePersist
    @PreUpdate
    void hashPassword() {
        if (password != null && !Passwords.isHash(password)) password = Passwords.hash(password);
    }
}
