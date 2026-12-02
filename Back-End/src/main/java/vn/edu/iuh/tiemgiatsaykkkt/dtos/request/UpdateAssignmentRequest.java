package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
public class UpdateAssignmentRequest {
    @NotNull(message = "Chưa chọn shipper")
    @Positive(message = "ID shipper phải lớn hơn 0")
    private Long deliveryStaffId;

    @NotNull(message = "Chưa chọn buổi giao")
    @Positive(message = "ID buổi giao phải lớn hơn 0")
    private Long deliverySessionId;

    @NotNull(message = "Chưa chọn ngày hẹn")
    private LocalDate expectedDeliveryDate;

    private LocalDate newReturnDate;
    @Positive(message = "ID buổi giao mới phải lớn hơn 0")
    private Long newReturnSessionId;

    private Boolean confirmedWithCustomer;
}
