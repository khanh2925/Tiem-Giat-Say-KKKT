package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;
import java.time.LocalDate;

@Getter
@Setter
public class PromotionRequest {
    @NotBlank(message = "Tên chương trình khuyến mãi không được để trống")
    @Size(max = 255, message = "Tên chương trình khuyến mãi không được vượt quá 255 ký tự")
    private String name;
    @NotNull(message = "Ngày bắt đầu không được để trống")
    private LocalDate startDate;
    @NotNull(message = "Ngày kết thúc không được để trống")
    private LocalDate endDate;
    @PositiveOrZero(message = "Điều kiện số kg không được âm")
    private Integer kg;
    @NotNull(message = "Mức giảm không được để trống")
    @Min(value = 1, message = "Mức giảm phải từ 1 đến 100%")
    @Max(value = 100, message = "Mức giảm phải từ 1 đến 100%")
    private Integer discount;
    private Boolean active;
}
