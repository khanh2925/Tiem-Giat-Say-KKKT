package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import java.time.LocalDate;

import java.util.List;

// Dữ liệu gửi lên khi tạo đơn (online hoặc tại quầy)
public class OrderRequest {
    private Long customerId;         // null nếu là khách vãng lai (tạo tại quầy)
    private String customerName;
    private String customerPhone;
    private Boolean isPickup;        // true: shipper tới nhà lấy đồ
    private Boolean isDelivery;      // true: giặt xong shipper giao tận nhà
    private LocalDate pickupDate;    // ngày + buổi hẹn lấy / mang đồ tới (đặt online)
    private Long pickupSessionId;
    private LocalDate returnDate;    // ngày + buổi hẹn giao lại (bắt buộc khi giao tận nhà)
    private Long returnSessionId;
    private String receiverName;
    private String receiverPhone;
    private String receiverStreet;
    private Long deliveryAreaId;     // null nếu khách nhận tại quầy
    private Long receivingStaffId;   // bắt buộc khi tạo đơn tại quầy
    private Long promotionId;        // null nếu không áp dụng khuyến mãi
    private String note;
    private List<OrderItemRequest> items;

    public OrderRequest() {
    }

    public Long getCustomerId() {
        return customerId;
    }

    public void setCustomerId(Long customerId) {
        this.customerId = customerId;
    }

    public String getCustomerName() {
        return customerName;
    }

    public void setCustomerName(String customerName) {
        this.customerName = customerName;
    }

    public String getCustomerPhone() {
        return customerPhone;
    }

    public void setCustomerPhone(String customerPhone) {
        this.customerPhone = customerPhone;
    }

    public Boolean getIsPickup() {
        return isPickup;
    }

    public void setIsPickup(Boolean isPickup) {
        this.isPickup = isPickup;
    }

    public String getReceiverName() {
        return receiverName;
    }

    public void setReceiverName(String receiverName) {
        this.receiverName = receiverName;
    }

    public String getReceiverPhone() {
        return receiverPhone;
    }

    public void setReceiverPhone(String receiverPhone) {
        this.receiverPhone = receiverPhone;
    }

    public String getReceiverStreet() {
        return receiverStreet;
    }

    public void setReceiverStreet(String receiverStreet) {
        this.receiverStreet = receiverStreet;
    }

    public Long getDeliveryAreaId() {
        return deliveryAreaId;
    }

    public void setDeliveryAreaId(Long deliveryAreaId) {
        this.deliveryAreaId = deliveryAreaId;
    }

    public Long getReceivingStaffId() {
        return receivingStaffId;
    }

    public void setReceivingStaffId(Long receivingStaffId) {
        this.receivingStaffId = receivingStaffId;
    }

    public Long getPromotionId() {
        return promotionId;
    }

    public void setPromotionId(Long promotionId) {
        this.promotionId = promotionId;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }

    public List<OrderItemRequest> getItems() {
        return items;
    }

    public void setItems(List<OrderItemRequest> items) {
        this.items = items;
    }

    public Boolean getIsDelivery() { return isDelivery; }
    public void setIsDelivery(Boolean isDelivery) { this.isDelivery = isDelivery; }

    public LocalDate getPickupDate() { return pickupDate; }
    public void setPickupDate(LocalDate pickupDate) { this.pickupDate = pickupDate; }

    public Long getPickupSessionId() { return pickupSessionId; }
    public void setPickupSessionId(Long pickupSessionId) { this.pickupSessionId = pickupSessionId; }

    public LocalDate getReturnDate() { return returnDate; }
    public void setReturnDate(LocalDate returnDate) { this.returnDate = returnDate; }

    public Long getReturnSessionId() { return returnSessionId; }
    public void setReturnSessionId(Long returnSessionId) { this.returnSessionId = returnSessionId; }
}
