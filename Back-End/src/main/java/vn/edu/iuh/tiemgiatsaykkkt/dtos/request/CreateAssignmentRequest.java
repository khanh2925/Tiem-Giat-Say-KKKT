package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import java.time.LocalDate;

public class CreateAssignmentRequest {
    private Long orderId;
    private Long deliveryStaffId;
    private Long deliverySessionId;
    private Long deliveryAreaId;
    private LocalDate expectedDeliveryDate;
    private String assignmentType; // PICKUP hoặc RETURN

    public CreateAssignmentRequest() {
    }

    public CreateAssignmentRequest(Long orderId, Long deliveryStaffId, Long deliverySessionId, Long deliveryAreaId, LocalDate expectedDeliveryDate, String assignmentType) {
        this.orderId = orderId;
        this.deliveryStaffId = deliveryStaffId;
        this.deliverySessionId = deliverySessionId;
        this.deliveryAreaId = deliveryAreaId;
        this.expectedDeliveryDate = expectedDeliveryDate;
        this.assignmentType = assignmentType;
    }

    public Long getOrderId() {
        return orderId;
    }

    public void setOrderId(Long orderId) {
        this.orderId = orderId;
    }

    public Long getDeliveryStaffId() {
        return deliveryStaffId;
    }

    public void setDeliveryStaffId(Long deliveryStaffId) {
        this.deliveryStaffId = deliveryStaffId;
    }

    public Long getDeliverySessionId() {
        return deliverySessionId;
    }

    public void setDeliverySessionId(Long deliverySessionId) {
        this.deliverySessionId = deliverySessionId;
    }

    public Long getDeliveryAreaId() {
        return deliveryAreaId;
    }

    public void setDeliveryAreaId(Long deliveryAreaId) {
        this.deliveryAreaId = deliveryAreaId;
    }

    public LocalDate getExpectedDeliveryDate() {
        return expectedDeliveryDate;
    }

    public void setExpectedDeliveryDate(LocalDate expectedDeliveryDate) {
        this.expectedDeliveryDate = expectedDeliveryDate;
    }

    public String getAssignmentType() {
        return assignmentType;
    }

    public void setAssignmentType(String assignmentType) {
        this.assignmentType = assignmentType;
    }
}
