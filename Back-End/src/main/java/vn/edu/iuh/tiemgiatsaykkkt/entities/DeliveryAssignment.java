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
    private String assignmentType;
    @ManyToOne private Order order;
    @ManyToOne private Employee deliveryStaff;
    @OneToMany(mappedBy = "deliveryAssignment") private List<DeliveryImage> deliveryImages;
}
