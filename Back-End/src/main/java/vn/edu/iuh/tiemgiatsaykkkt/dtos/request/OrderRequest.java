package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import java.util.List;

// Dữ liệu gửi lên khi tạo đơn (online hoặc tại quầy)
public class OrderRequest {
    private Long customerId;         // null nếu là khách vãng lai (tạo tại quầy)
    private String customerName;
    private String customerPhone;
    private Boolean isPickup;        // true: nhân viên đến nhà lấy đồ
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
}
