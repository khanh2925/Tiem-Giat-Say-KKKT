package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import lombok.Getter;
import lombok.Setter;
import java.time.LocalDate;

@Getter
@Setter
public class CreateAssignmentRequest {
    @NotNull(message = "Chưa chọn đơn hàng")
    @Positive(message = "ID đơn hàng phải lớn hơn 0")
    private Long orderId;
    @NotNull(message = "Chưa chọn shipper")
    @Positive(message = "ID shipper phải lớn hơn 0")
    private Long deliveryStaffId;
    @NotNull(message = "Chưa chọn buổi giao")
    @Positive(message = "ID buổi giao phải lớn hơn 0")
    private Long deliverySessionId;
    @Positive(message = "ID khu vực phải lớn hơn 0")
    private Long deliveryAreaId;
    private LocalDate expectedDeliveryDate;
    @NotNull(message = "Chưa chọn loại lượt giao nhận")
    @Pattern(regexp = "\\s*(PICKUP|RETURN)\\s*", flags = Pattern.Flag.CASE_INSENSITIVE,
            message = "Loại lượt chỉ được là PICKUP (lấy đồ) hoặc RETURN (giao đồ)")
    private String assignmentType; // PICKUP hoặc RETURN
    private Boolean confirmedWithCustomer; // nhân viên đã gọi xác nhận với khách khi lượt đi khác lịch khách hẹn
}
