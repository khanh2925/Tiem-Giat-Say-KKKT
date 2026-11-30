package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import vn.edu.iuh.tiemgiatsaykkkt.enums.PaymentStatus;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@Entity
public class Payment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private double amount;
    @ManyToOne(fetch = FetchType.LAZY) private PaymentMethod paymentMethod;
    private String transactionId;
    private LocalDateTime paymentDate;
    @Enumerated(EnumType.STRING) private PaymentStatus status;
    @OneToOne(fetch = FetchType.LAZY) @JoinColumn(name = "order_id") private Order order;
}
