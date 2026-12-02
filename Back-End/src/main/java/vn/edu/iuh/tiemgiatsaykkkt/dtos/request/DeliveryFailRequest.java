package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DeliveryFailRequest {
    @NotBlank(message = "Lý do không thành công không được để trống")
    @Size(max = 255, message = "Lý do tối đa 255 ký tự")
    private String reason;
    private String note;
}
