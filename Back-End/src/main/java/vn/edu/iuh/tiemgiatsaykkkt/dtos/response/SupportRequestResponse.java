package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import lombok.Getter;
import lombok.Setter;
import java.time.LocalDateTime;

@Getter
@Setter
public class SupportRequestResponse {
    private Long id;
    private String title;
    private String content;
    private String response;
    private String customerReply;
    private String status;
    private LocalDateTime createdAt;
    private LocalDateTime resolvedAt;
    private Long customerId;
    private String customerName;
    private String customerPhone;
    private Long orderId;
    private Long handledById;
    private String handledByName;
}
