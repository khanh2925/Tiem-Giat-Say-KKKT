package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class DeliveryAreaResponse {
    private final Long id;
    private final String name;
    private final double feePerTurn;
    private final Boolean isActive;
}
