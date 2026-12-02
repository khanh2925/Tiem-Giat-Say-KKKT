package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import lombok.Getter;
import lombok.Setter;
import java.time.LocalDateTime;

@Getter
@Setter
public class OrderImageResponse {
    private Long id;
    private String imgUrl;
    private String note;
    private LocalDateTime createdAt;
    private String stage;   // INTAKE (kiểm đồ) hoặc PACKED (đóng gói)
}
