package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SupportRespondRequest {
    private Long employeeId;
    private String response;
    private String status;
}
