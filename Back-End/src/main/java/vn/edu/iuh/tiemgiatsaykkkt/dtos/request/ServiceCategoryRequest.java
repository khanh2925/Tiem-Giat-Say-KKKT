package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ServiceCategoryRequest {
    @NotBlank(message = "Tên loại dịch vụ không được để trống")
    @Size(max = 255, message = "Tên loại dịch vụ không được vượt quá 255 ký tự")
    private String name;
}
