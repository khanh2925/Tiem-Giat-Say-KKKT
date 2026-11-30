package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import jakarta.validation.constraints.Positive;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PickupConfirmRequest {
    @Positive(message = "Số túi đồ phải lớn hơn 0")
    private Integer bagCount;
    private String imgUrl;
    private String note;
}
