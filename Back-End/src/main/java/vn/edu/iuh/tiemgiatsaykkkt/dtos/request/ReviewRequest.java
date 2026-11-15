package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ReviewRequest {
    private Long orderId;
    private Long customerId;
    private Integer rating;
    private String comment;
}
