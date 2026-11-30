package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import vn.edu.iuh.tiemgiatsaykkkt.enums.DeliveryStatus;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@Entity
public class DeliveryAssignment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private LocalDate expectedDeliveryDate;
    private LocalDateTime deliveredAt;
    @Enumerated(EnumType.STRING) private DeliveryStatus deliveryStatus;
    private String assignmentType;   // PICKUP (lấy đồ), RETURN (trả đồ)
    @ManyToOne(fetch = FetchType.LAZY) private Order order;
    @ManyToOne(fetch = FetchType.LAZY) private Employee deliveryStaff;
    @ManyToOne(fetch = FetchType.LAZY) private DeliverySession deliverySession;
    @ManyToOne(fetch = FetchType.LAZY) private DeliveryArea deliveryArea;
    @OneToMany(mappedBy = "deliveryAssignment") private List<DeliveryImage> deliveryImages;
}
