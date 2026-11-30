package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ReviewRequest {
    @NotNull(message = "Thiếu mã đơn hàng")
    private Long orderId;
    @NotNull(message = "Thiếu mã khách hàng")
    private Long customerId;
    @NotNull(message = "Số sao là bắt buộc")
    @Min(value = 1, message = "Số sao phải từ 1 đến 5")
    @Max(value = 5, message = "Số sao phải từ 1 đến 5")
    private Integer rating;
    @Size(max = 255, message = "Góp ý không được quá 255 ký tự")
    private String comment;
}
