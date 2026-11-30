package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import lombok.Getter;
import lombok.Setter;
import java.time.LocalDate;

@Getter
@Setter
public class CreateAssignmentRequest {
    private Long orderId;
    private Long deliveryStaffId;
    private Long deliverySessionId;
    private Long deliveryAreaId;
    private LocalDate expectedDeliveryDate;
    private String assignmentType; // PICKUP hoặc RETURN
    private Boolean confirmedWithCustomer; // nhân viên đã gọi xác nhận với khách khi lượt đi khác lịch khách hẹn
}
