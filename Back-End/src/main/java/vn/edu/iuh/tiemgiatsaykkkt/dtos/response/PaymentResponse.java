package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import lombok.Getter;
import lombok.Setter;
import vn.edu.iuh.tiemgiatsaykkkt.enums.PaymentStatus;
import java.time.LocalDateTime;

@Getter
@Setter
public class PaymentResponse {
    private Long id;
    private Long orderId;
    private double amount;
    private String paymentMethodName;
    private String transactionId;
    private LocalDateTime paymentDate;
    private PaymentStatus status;
}
