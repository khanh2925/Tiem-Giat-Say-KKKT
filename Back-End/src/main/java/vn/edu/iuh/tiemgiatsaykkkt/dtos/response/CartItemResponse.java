package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CartItemResponse {
    private Long id;
    private Long serviceId;
    private String serviceName;
    private String unit;
    private double unitPrice;
    private double quantity;
    private double subtotal;
    private Boolean isActive;
}
