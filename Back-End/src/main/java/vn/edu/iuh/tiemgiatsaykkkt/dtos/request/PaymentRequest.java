package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

public class PaymentRequest {
    private Long orderId;
    private Long paymentMethodId;
    private String transactionId;    // mã giao dịch chuyển khoản (nếu có)

    public PaymentRequest() {
    }

    public Long getOrderId() {
        return orderId;
    }

    public void setOrderId(Long orderId) {
        this.orderId = orderId;
    }

    public Long getPaymentMethodId() {
        return paymentMethodId;
    }

    public void setPaymentMethodId(Long paymentMethodId) {
        this.paymentMethodId = paymentMethodId;
    }

    public String getTransactionId() {
        return transactionId;
    }

    public void setTransactionId(String transactionId) {
        this.transactionId = transactionId;
    }
}
