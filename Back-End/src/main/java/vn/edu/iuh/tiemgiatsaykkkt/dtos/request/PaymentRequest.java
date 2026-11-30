package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PaymentRequest {
    private Long orderId;
    private Long paymentMethodId;
    private String transactionId;    // mã giao dịch chuyển khoản (nếu có)
}
