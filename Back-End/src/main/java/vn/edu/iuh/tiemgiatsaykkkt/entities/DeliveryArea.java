package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

// Khu vực giao nhận (các phường gần tiệm) + phí mỗi lượt
@Getter
@Setter
@NoArgsConstructor
@Entity
public class DeliveryArea {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;
    private double feePerTurn;
    private Boolean isActive = false;
}
