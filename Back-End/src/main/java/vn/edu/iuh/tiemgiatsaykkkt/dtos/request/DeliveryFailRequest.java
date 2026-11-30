package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import jakarta.validation.constraints.Positive;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DeliveryFailRequest {
    private String reason;
    @Positive(message = "Số lần hụt phải lớn hơn 0")
    private Integer attemptCount;
    private String note;
}
