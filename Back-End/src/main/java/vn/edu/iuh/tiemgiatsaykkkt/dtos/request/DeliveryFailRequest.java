package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DeliveryFailRequest {
    private String reason;
    private Integer attemptCount;
    private String note;
}
