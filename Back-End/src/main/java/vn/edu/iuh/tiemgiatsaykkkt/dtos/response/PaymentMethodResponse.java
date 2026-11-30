package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PaymentMethodResponse {
    private Long id;
    private String name;
    private String description;
    private Boolean isActive;
}
