package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import lombok.Getter;
import lombok.Setter;

// Body của POST /api/auth/login: username là email hoặc số điện thoại
@Getter
@Setter
public class LoginRequest {
    private String username;
    private String password;
}
