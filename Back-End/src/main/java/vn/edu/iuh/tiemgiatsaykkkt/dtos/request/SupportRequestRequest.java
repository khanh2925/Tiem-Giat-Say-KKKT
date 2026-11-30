package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SupportRequestRequest {
    private Long customerId;
    private Long orderId;
    private String title;
    private String content;
}
