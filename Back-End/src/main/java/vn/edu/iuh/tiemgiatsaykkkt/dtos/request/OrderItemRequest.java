package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import lombok.Getter;
import lombok.Setter;

// 1 dòng dịch vụ khách chọn trong đơn
@Getter
@Setter
public class OrderItemRequest {
    private Long serviceId;
    private double quantity;        // số kg hoặc số món
    private String itemCondition;   // tình trạng đồ lúc nhận (rách, ố...)
}
