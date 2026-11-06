package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

public class DeliveryFailRequest {
    private String reason;
    private Integer attemptCount;
    private String note;

    public DeliveryFailRequest() {
    }

    public DeliveryFailRequest(String reason, Integer attemptCount, String note) {
        this.reason = reason;
        this.attemptCount = attemptCount;
        this.note = note;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }

    public Integer getAttemptCount() {
        return attemptCount;
    }

    public void setAttemptCount(Integer attemptCount) {
        this.attemptCount = attemptCount;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }
}
