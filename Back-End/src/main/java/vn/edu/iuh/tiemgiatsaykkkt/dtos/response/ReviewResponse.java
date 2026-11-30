package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import lombok.Getter;
import lombok.Setter;
import java.time.LocalDateTime;

@Getter
@Setter
public class ReviewResponse {
    private Long id;
    private Long orderId;
    private Long customerId;
    private String customerName;
    private String customerPhone;
    private Integer rating;
    private String comment;
    private LocalDateTime createdAt;
    private boolean hidden;          // Lombok sinh isHidden() -> JSON "hidden"
    private String serviceSummary;
}
