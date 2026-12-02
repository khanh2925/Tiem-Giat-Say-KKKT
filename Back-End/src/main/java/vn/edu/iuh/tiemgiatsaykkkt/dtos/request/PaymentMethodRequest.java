package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PaymentMethodRequest {
    @NotBlank(message = "Tên phương thức thanh toán không được để trống")
    @Size(max = 255, message = "Tên phương thức thanh toán không được vượt quá 255 ký tự")
    private String name;
    @Size(max = 255, message = "Mô tả không được vượt quá 255 ký tự")
    private String description;
    private Boolean isActive;
}
