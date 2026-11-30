package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SupportRespondRequest {
    private Long employeeId;
    @NotBlank(message = "Nội dung phản hồi không được để trống")
    private String response;
    private String status;
}
