package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

// Dữ liệu trả về cho Front-End (không trả thẳng entity để tránh JSON lặp vô hạn)
public class OrderResponse {
    private Long id;
    private OrderStatus status;
    private double totalPrice;
    private double shippingFee;
    private String note;
    private Boolean isPickup;
    private Boolean isDelivery;
    private LocalDate pickupDate;
    private String pickupSessionName;      // "Sáng (08:00–11:00)"
    private Long pickupSessionId;
    private Long returnSessionId;
    private LocalDate returnDate;
    private String returnSessionName;
    private LocalDateTime receivedDate;
    private LocalDateTime returnedDate;
    private Long customerId;
    private String customerName;
    private String customerPhone;
    private String receiverName;
    private String receiverPhone;
    private String receiverStreet;
    private String deliveryAreaName;
    private String receivingStaffName;
    private Long promotionId;
    private String promotionName;
    private double discountAmount;
    private List<OrderItemResponse> items;
    private List<OrderImageResponse> images;   // ảnh tiếp nhận

    public OrderResponse() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public OrderStatus getStatus() {
        return status;
    }

    public void setStatus(OrderStatus status) {
        this.status = status;
    }

    public double getTotalPrice() {
        return totalPrice;
    }

    public void setTotalPrice(double totalPrice) {
        this.totalPrice = totalPrice;
    }

    public double getShippingFee() {
        return shippingFee;
    }

    public void setShippingFee(double shippingFee) {
        this.shippingFee = shippingFee;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }

    public Boolean getIsPickup() {
        return isPickup;
    }

    public void setIsPickup(Boolean isPickup) {
        this.isPickup = isPickup;
    }

    public LocalDateTime getReceivedDate() {
        return receivedDate;
    }

    public void setReceivedDate(LocalDateTime receivedDate) {
        this.receivedDate = receivedDate;
    }

    public LocalDateTime getReturnedDate() {
        return returnedDate;
    }

    public void setReturnedDate(LocalDateTime returnedDate) {
        this.returnedDate = returnedDate;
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

    public String getDeliveryAreaName() {
        return deliveryAreaName;
    }

    public void setDeliveryAreaName(String deliveryAreaName) {
        this.deliveryAreaName = deliveryAreaName;
    }

    public String getReceivingStaffName() {
        return receivingStaffName;
    }

    public void setReceivingStaffName(String receivingStaffName) {
        this.receivingStaffName = receivingStaffName;
    }

    public Long getPromotionId() {
        return promotionId;
    }

    public void setPromotionId(Long promotionId) {
        this.promotionId = promotionId;
    }

    public String getPromotionName() {
        return promotionName;
    }

    public void setPromotionName(String promotionName) {
        this.promotionName = promotionName;
    }

    public double getDiscountAmount() {
        return discountAmount;
    }

    public void setDiscountAmount(double discountAmount) {
        this.discountAmount = discountAmount;
    }

    public List<OrderItemResponse> getItems() {
        return items;
    }

    public void setItems(List<OrderItemResponse> items) {
        this.items = items;
    }

    public List<OrderImageResponse> getImages() {
        return images;
    }

    public void setImages(List<OrderImageResponse> images) {
        this.images = images;
    }

    public Boolean getIsDelivery() { return isDelivery; }
    public void setIsDelivery(Boolean isDelivery) { this.isDelivery = isDelivery; }

    public LocalDate getPickupDate() { return pickupDate; }
    public void setPickupDate(LocalDate pickupDate) { this.pickupDate = pickupDate; }

    public String getPickupSessionName() { return pickupSessionName; }
    public void setPickupSessionName(String pickupSessionName) { this.pickupSessionName = pickupSessionName; }

    public LocalDate getReturnDate() { return returnDate; }
    public void setReturnDate(LocalDate returnDate) { this.returnDate = returnDate; }

    public String getReturnSessionName() { return returnSessionName; }
    public void setReturnSessionName(String returnSessionName) { this.returnSessionName = returnSessionName; }

    public Long getPickupSessionId() { return pickupSessionId; }
    public void setPickupSessionId(Long pickupSessionId) { this.pickupSessionId = pickupSessionId; }

    public Long getReturnSessionId() { return returnSessionId; }
    public void setReturnSessionId(Long returnSessionId) { this.returnSessionId = returnSessionId; }
}
