package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PickupConfirmRequest {
    private Integer bagCount;
    private String imgUrl;
    private String note;
}
