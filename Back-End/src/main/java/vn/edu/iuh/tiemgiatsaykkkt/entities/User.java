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
@Table(
        name = "user",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_user_email", columnNames = "email"),
                @UniqueConstraint(name = "uk_user_phone", columnNames = "phone_number")
        }
)
@Inheritance(strategy = InheritanceType.JOINED)
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false)
    private String email;
    @Column(nullable = false)
    private String password;
    @Column(name = "phone_number", nullable = false, length = 20)
    private String phoneNumber;
    @Column(nullable = false)
    private String name;
    private LocalDate dateOfBirth;
    @Column(nullable = false)
    private Boolean active = true;

    // Mật khẩu luôn được băm BCrypt trước khi ghi DB (service chỉ cần setPassword mật khẩu gõ vào)
    @PrePersist
    @PreUpdate
    void hashPassword() {
        if (password != null && !Passwords.isHash(password)) password = Passwords.hash(password);
    }
}
