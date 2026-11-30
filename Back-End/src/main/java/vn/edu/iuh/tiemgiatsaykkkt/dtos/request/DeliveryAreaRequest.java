package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DeliveryAreaRequest {
    private String name;
    private double feePerTurn;
    private Boolean isActive = false;
}
