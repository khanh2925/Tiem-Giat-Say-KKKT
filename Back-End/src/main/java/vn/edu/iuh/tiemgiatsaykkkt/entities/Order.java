package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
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
}
