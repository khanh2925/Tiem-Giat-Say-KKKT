package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.PaymentStatus;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "orders")
public class Order {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private Double totalPrice;
    @Column(name = "discount_amount")
    private Double discountAmount = 0.0;         // số tiền giảm giá (0 nếu không có khuyến mãi)
    @Enumerated(EnumType.STRING) private OrderStatus status;
    @Column(columnDefinition = "TEXT")   // note dài vì có ghi log tiếp nhận đồ
    private String note;
    private Boolean isPickup;          // shipper tới nhà lấy đồ (false: khách tự mang tới quầy)
    private Boolean isDelivery;        // giặt xong shipper giao tận nhà (false: khách tự tới quầy lấy). Đơn cũ null -> theo isPickup
    private LocalDate pickupDate;      // ngày hẹn lấy đồ / khách mang đồ tới
    @ManyToOne(fetch = FetchType.LAZY) private DeliverySession pickupSession;
    private LocalDate returnDate;      // ngày hẹn giao lại (chỉ khi giao tận nhà)
    @ManyToOne(fetch = FetchType.LAZY) private DeliverySession returnSession;
    private LocalDateTime createdAt;   // thời điểm tạo đơn, cố định cho báo cáo thống kê
    private LocalDateTime receivedDate;
    private LocalDateTime returnedDate;
    private LocalDateTime readyDate;   // lúc giặt xong, bắt đầu tính ngày giữ đồ ở tiệm (R15)
    private String customerName;       // hỗ trợ khách vãng lai
    private String customerPhone;      // hỗ trợ khách vãng lai
    private String receiverName;
    private String receiverPhone;
    private String receiverStreet;     // số nhà, tên đường
    private double shippingFee;        // phí ship
    @ManyToOne(fetch = FetchType.LAZY) private DeliveryArea deliveryArea;   // null nếu nhận tại quầy
    @ManyToOne(fetch = FetchType.LAZY) private Customer customer;           // null nếu là khách vãng lai
    @ManyToOne(fetch = FetchType.LAZY) private Employee receivingStaff;
    @ManyToOne(fetch = FetchType.LAZY) private Promotion promotion;
    @OneToMany(mappedBy = "order") private List<OrderDetail> orderDetails;
    @OneToOne(fetch = FetchType.LAZY, mappedBy = "order") private Payment payment;
    private Long deliveryPayosCode;
    private String deliveryPayosUrl;
    @Column(length = 1024) private String deliveryPayosQr;
    @OneToMany(mappedBy = "order") private List<DeliveryAssignment> deliveryAssignments;
    @OneToMany(mappedBy = "order") private List<OrderImage> orderImages;   // ảnh tiếp nhận

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }

    public boolean isPaidInFull(Payment recordedPayment) {
        return recordedPayment != null && recordedPayment.getStatus() == PaymentStatus.SUCCESS
                && totalPrice != null && Math.round(recordedPayment.getAmount()) >= Math.round(totalPrice);
    }

    // Đơn có giao tận nhà không (đơn tạo trước khi có cột is_delivery thì lấy theo isPickup)
    public boolean homeDelivery() {
        return isDelivery != null ? isDelivery : Boolean.TRUE.equals(isPickup);
    }

    // Bỏ 1 chiều tận nhà vì khách tự làm (pickupLeg = true: tự mang đồ tới; false: tự tới quầy lấy):
    // trừ phí chiều đó khỏi đơn và ghi 1 dòng nhật ký
    public double dropLeg(boolean pickupLeg) {
        boolean delivery = homeDelivery();
        int turns = (Boolean.TRUE.equals(isPickup) ? 1 : 0) + (delivery ? 1 : 0);
        double leg = turns > 0 ? shippingFee / turns : 0;
        if (pickupLeg) { isPickup = false; isDelivery = delivery; } else { isDelivery = false; }
        shippingFee -= leg;
        if (totalPrice != null) totalPrice -= leg;
        return leg;   // service ghi nhật ký (MongoDB) kèm số tiền đã trừ
    }
}
