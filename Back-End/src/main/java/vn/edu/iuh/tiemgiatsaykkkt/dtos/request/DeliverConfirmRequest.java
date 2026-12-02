package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import com.fasterxml.jackson.annotation.JsonSetter;
import com.fasterxml.jackson.databind.JsonNode;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DeliverConfirmRequest {
    public enum PaymentMethod { CASH, PAYOS }

    @Setter(AccessLevel.NONE)
    private Boolean isPaymentConfirmed;
    private PaymentMethod paymentMethod;
    private String imgUrl;
    private String note;

    @JsonSetter("isPaymentConfirmed")
    public void readPaymentConfirmation(JsonNode value) {
        if (value != null && !value.isNull() && !value.isBoolean()) {
            throw new IllegalArgumentException("Xác nhận thanh toán phải là true hoặc false");
        }
        isPaymentConfirmed = value == null || value.isNull() ? null : value.booleanValue();
    }
}
