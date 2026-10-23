package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "orders")
public class Order {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private Double totalPrice;
    @Enumerated(EnumType.STRING) private OrderStatus status;
    @Column(columnDefinition = "TEXT")   // note dài vì có ghi log tiếp nhận đồ
    private String note;
    private Boolean isPickup;          // nhân viên đến lấy đồ hay không
    private LocalDateTime receivedDate;
    private LocalDateTime returnedDate;
    private String customerName;       // hỗ trợ khách vãng lai
    private String customerPhone;      // hỗ trợ khách vãng lai
    private String receiverName;
    private String receiverPhone;
    private String receiverStreet;     // số nhà, tên đường
    private double shippingFee;        // phí ship
    @ManyToOne private DeliveryArea deliveryArea;   // null nếu nhận tại quầy
    @ManyToOne private Customer customer;           // null nếu là khách vãng lai
    @ManyToOne private Employee receivingStaff;
    @ManyToOne private Promotion promotion;
    @OneToMany(mappedBy = "order") private List<OrderDetail> orderDetails;
    @OneToOne(mappedBy = "order") private Payment payment;
    @OneToMany(mappedBy = "order") private List<DeliveryAssignment> deliveryAssignments;
    @OneToMany(mappedBy = "order") private List<OrderImage> orderImages;   // ảnh tiếp nhận

    public Order() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Double getTotalPrice() {
        return totalPrice;
    }

    public void setTotalPrice(Double totalPrice) {
        this.totalPrice = totalPrice;
    }

    public OrderStatus getStatus() {
        return status;
    }

    public void setStatus(OrderStatus status) {
        this.status = status;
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

    public double getShippingFee() {
        return shippingFee;
    }

    public void setShippingFee(double shippingFee) {
        this.shippingFee = shippingFee;
    }

    public DeliveryArea getDeliveryArea() {
        return deliveryArea;
    }

    public void setDeliveryArea(DeliveryArea deliveryArea) {
        this.deliveryArea = deliveryArea;
    }

    public Customer getCustomer() {
        return customer;
    }

    public void setCustomer(Customer customer) {
        this.customer = customer;
    }

    public Employee getReceivingStaff() {
        return receivingStaff;
    }

    public void setReceivingStaff(Employee receivingStaff) {
        this.receivingStaff = receivingStaff;
    }

    public Promotion getPromotion() {
        return promotion;
    }

    public void setPromotion(Promotion promotion) {
        this.promotion = promotion;
    }

    public List<OrderDetail> getOrderDetails() {
        return orderDetails;
    }

    public void setOrderDetails(List<OrderDetail> orderDetails) {
        this.orderDetails = orderDetails;
    }

    public Payment getPayment() {
        return payment;
    }

    public void setPayment(Payment payment) {
        this.payment = payment;
    }

    public List<DeliveryAssignment> getDeliveryAssignments() {
        return deliveryAssignments;
    }

    public void setDeliveryAssignments(List<DeliveryAssignment> deliveryAssignments) {
        this.deliveryAssignments = deliveryAssignments;
    }

    public List<OrderImage> getOrderImages() {
        return orderImages;
    }

    public void setOrderImages(List<OrderImage> orderImages) {
        this.orderImages = orderImages;
    }
}
