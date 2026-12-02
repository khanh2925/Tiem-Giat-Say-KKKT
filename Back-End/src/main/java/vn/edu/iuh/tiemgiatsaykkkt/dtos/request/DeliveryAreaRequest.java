package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DeliveryAreaRequest {
    @Size(max = 255, message = "Tên khu vực không được vượt quá 255 ký tự")
    private String name;
    private double feePerTurn;
    private Boolean isActive;
}
