package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AddressResponse {
    private Long id;
    private String address;
    private Boolean isDefault;
    private Long deliveryAreaId;
    private String deliveryAreaName;
}
