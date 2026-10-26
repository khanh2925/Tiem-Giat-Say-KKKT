package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalTime;

// Khung giờ lấy/trả đồ khách chọn khi đặt
@Getter
@Setter
@NoArgsConstructor
@Entity
public class DeliverySession {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;
    private LocalTime startTime;
    private LocalTime endTime;
    private Boolean isActive = false;
}
