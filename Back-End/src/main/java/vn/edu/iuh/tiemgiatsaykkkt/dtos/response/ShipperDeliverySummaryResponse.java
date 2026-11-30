package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ShipperDeliverySummaryResponse {
    private Long shipperId;
    private String shipperName;
    private long pickedUpOrders;
    private long deliveredOrders;
}
