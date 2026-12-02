package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ServiceRequest {
    @NotBlank(message = "Tên dịch vụ không được để trống")
    @Size(max = 255, message = "Tên dịch vụ không được vượt quá 255 ký tự")
    private String name;
    @Size(max = 255, message = "Mô tả không được vượt quá 255 ký tự")
    private String description;
    @NotNull(message = "Giá dịch vụ là bắt buộc")
    @Positive(message = "Giá dịch vụ phải lớn hơn 0")
    private Double price;
    @NotBlank(message = "Đơn vị tính là bắt buộc")
    @Pattern(regexp = "KG|ITEM", message = "Đơn vị tính chỉ là KG hoặc ITEM")
    private String unit;
    @NotNull(message = "Vui lòng chọn loại dịch vụ")
    private Long categoryId;
    private String imageUrl;
    private Boolean isActive;
}
