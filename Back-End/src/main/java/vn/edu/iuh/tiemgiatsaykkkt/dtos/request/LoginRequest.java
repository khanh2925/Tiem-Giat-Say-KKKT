package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

// Body của POST /api/auth/login: username là email hoặc số điện thoại
@Getter
@Setter
public class LoginRequest {
    @NotBlank(message = "Email hoặc số điện thoại không được để trống")
    @Size(max = 255, message = "Tài khoản không được vượt quá 255 ký tự")
    private String username;

    @NotBlank(message = "Mật khẩu không được để trống")
    @Size(max = 255, message = "Mật khẩu không được vượt quá 255 ký tự")
    private String password;
}
