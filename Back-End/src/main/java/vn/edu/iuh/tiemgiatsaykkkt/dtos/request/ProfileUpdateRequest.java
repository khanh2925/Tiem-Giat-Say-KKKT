package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;
import java.time.LocalDate;

@Getter
@Setter
public class ProfileUpdateRequest {
    @Size(max = 255, message = "Mật khẩu cũ không được vượt quá 255 ký tự")
    private String oldPassword;   // mật khẩu cũ (không bắt buộc; có gửi thì phải khớp)

    @Pattern(regexp = "^(?:\\s*|.{6,255})$", message = "Mật khẩu phải có ít nhất 6 ký tự")
    private String password;

    @Pattern(regexp = "^\\s*0(?:[\\s.\\-]*\\d){9}\\s*$",
            message = "Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0")
    private String phoneNumber;

    @Size(max = 255, message = "Họ tên không được vượt quá 255 ký tự")
    private String name;
    private LocalDate dateOfBirth;
}
