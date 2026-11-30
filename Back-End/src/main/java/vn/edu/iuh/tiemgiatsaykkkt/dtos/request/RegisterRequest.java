package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import lombok.Getter;
import lombok.Setter;
import java.time.LocalDate;

@Getter
@Setter
public class RegisterRequest {
    private String email;
    private String password;
    private String phoneNumber;
    private String name;
    private LocalDate dateOfBirth;
}
