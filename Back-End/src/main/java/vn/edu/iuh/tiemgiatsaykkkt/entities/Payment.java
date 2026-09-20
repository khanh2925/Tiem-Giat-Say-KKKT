package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import vn.edu.iuh.tiemgiatsaykkkt.enums.*;
import java.time.LocalDateTime;

@Entity
public class Payment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private double amount;
    @Enumerated(EnumType.STRING) private PaymentMethod paymentMethod;
    private String transactionId;
    private LocalDateTime paymentDate;
    @Enumerated(EnumType.STRING) private PaymentStatus status;
    @OneToOne @JoinColumn(name = "order_id") private Order order;
}
