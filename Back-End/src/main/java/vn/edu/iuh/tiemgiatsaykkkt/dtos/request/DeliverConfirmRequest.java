package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DeliverConfirmRequest {
    private Boolean isPaymentConfirmed;
    private String imgUrl;
    private String note;
}
