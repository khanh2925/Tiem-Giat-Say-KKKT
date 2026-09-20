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
    private String note;
    private Boolean isPickup;
    private LocalDateTime receivedDate;
    private LocalDateTime returnedDate;
    private String customerName;
    private String customerPhone;
    private String receiverName;
    private String receiverPhone;
    private String receiverAddress;
    @ManyToOne private Customer customer;
    @ManyToOne private Employee receivingStaff;
    @ManyToOne private Promotion promotion;
    @OneToMany(mappedBy = "order") private List<OrderDetail> orderDetails;
    @OneToOne(mappedBy = "order") private Payment payment;
    @OneToMany(mappedBy = "order") private List<DeliveryAssignment> deliveryAssignments;
}
