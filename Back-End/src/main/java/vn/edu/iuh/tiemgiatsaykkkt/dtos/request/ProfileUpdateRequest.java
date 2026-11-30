package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import lombok.Getter;
import lombok.Setter;
import java.time.LocalDate;

@Getter
@Setter
public class ProfileUpdateRequest {
    private String oldPassword;   // mật khẩu cũ (không bắt buộc; có gửi thì phải khớp)
    private String password;
    private String phoneNumber;
    private String name;
    private LocalDate dateOfBirth;
}
