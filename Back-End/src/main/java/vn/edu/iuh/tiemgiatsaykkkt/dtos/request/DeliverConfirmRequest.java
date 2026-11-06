package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

public class DeliverConfirmRequest {
    private Boolean isPaymentConfirmed;
    private String imgUrl;
    private String note;

    public DeliverConfirmRequest() {
    }

    public DeliverConfirmRequest(Boolean isPaymentConfirmed, String imgUrl, String note) {
        this.isPaymentConfirmed = isPaymentConfirmed;
        this.imgUrl = imgUrl;
        this.note = note;
    }

    public Boolean getIsPaymentConfirmed() {
        return isPaymentConfirmed;
    }

    public void setIsPaymentConfirmed(Boolean isPaymentConfirmed) {
        this.isPaymentConfirmed = isPaymentConfirmed;
    }

    public String getImgUrl() {
        return imgUrl;
    }

    public void setImgUrl(String imgUrl) {
        this.imgUrl = imgUrl;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }
}
