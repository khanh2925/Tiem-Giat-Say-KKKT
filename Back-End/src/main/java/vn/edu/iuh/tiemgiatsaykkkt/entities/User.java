package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Inheritance(strategy = InheritanceType.JOINED)
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String email;
    private String password;
    private String phoneNumber;
    private String name;
    private LocalDate dateOfBirth;
    private String phone;
    private Boolean active;
}
