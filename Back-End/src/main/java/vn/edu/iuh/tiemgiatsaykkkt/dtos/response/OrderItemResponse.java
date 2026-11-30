package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class OrderItemResponse {
    private Long detailId;
    private Long serviceId;
    private String serviceName;
    private String unit;
    private double quantity;
    private double unitPrice;
    private double subtotal;         // quantity * unitPrice
    private String itemCondition;
}
