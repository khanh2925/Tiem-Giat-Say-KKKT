package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import vn.edu.iuh.tiemgiatsaykkkt.enums.DeliveryStatus;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Entity
public class DeliveryAssignment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private LocalDate expectedDeliveryDate;
    private LocalDateTime deliveredAt;
    @Enumerated(EnumType.STRING) private DeliveryStatus deliveryStatus;
    private String assignmentType;   // PICKUP (lấy đồ), RETURN (trả đồ)
    @ManyToOne private Order order;
    @ManyToOne private Employee deliveryStaff;
    @ManyToOne private DeliverySession deliverySession;
    @ManyToOne private DeliveryArea deliveryArea;
    @OneToMany(mappedBy = "deliveryAssignment") private List<DeliveryImage> deliveryImages;

    public DeliveryAssignment() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public LocalDate getExpectedDeliveryDate() {
        return expectedDeliveryDate;
    }

    public void setExpectedDeliveryDate(LocalDate expectedDeliveryDate) {
        this.expectedDeliveryDate = expectedDeliveryDate;
    }

    public LocalDateTime getDeliveredAt() {
        return deliveredAt;
    }

    public void setDeliveredAt(LocalDateTime deliveredAt) {
        this.deliveredAt = deliveredAt;
    }

    public DeliveryStatus getDeliveryStatus() {
        return deliveryStatus;
    }

    public void setDeliveryStatus(DeliveryStatus deliveryStatus) {
        this.deliveryStatus = deliveryStatus;
    }

    public String getAssignmentType() {
        return assignmentType;
    }

    public void setAssignmentType(String assignmentType) {
        this.assignmentType = assignmentType;
    }

    public Order getOrder() {
        return order;
    }

    public void setOrder(Order order) {
        this.order = order;
    }

    public Employee getDeliveryStaff() {
        return deliveryStaff;
    }

    public void setDeliveryStaff(Employee deliveryStaff) {
        this.deliveryStaff = deliveryStaff;
    }

    public DeliverySession getDeliverySession() {
        return deliverySession;
    }

    public void setDeliverySession(DeliverySession deliverySession) {
        this.deliverySession = deliverySession;
    }

    public DeliveryArea getDeliveryArea() {
        return deliveryArea;
    }

    public void setDeliveryArea(DeliveryArea deliveryArea) {
        this.deliveryArea = deliveryArea;
    }

    public List<DeliveryImage> getDeliveryImages() {
        return deliveryImages;
    }

    public void setDeliveryImages(List<DeliveryImage> deliveryImages) {
        this.deliveryImages = deliveryImages;
    }
}
