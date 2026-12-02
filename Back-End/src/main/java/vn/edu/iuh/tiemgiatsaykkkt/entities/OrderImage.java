package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import vn.edu.iuh.tiemgiatsaykkkt.enums.ImageStage;
import java.time.LocalDateTime;

// Ảnh chụp đồ ở tiệm: lúc kiểm đồ hoặc lúc đóng gói (khác DeliveryImage là ảnh lúc giao nhận)
@Getter
@Setter
@NoArgsConstructor
@Entity
public class OrderImage {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(columnDefinition = "LONGTEXT")   // chứa được ảnh dạng dataURL (base64) chụp từ điện thoại
    private String imgUrl;
    private String note;              // ghi chú vấn đề thấy trong ảnh (rách, ố...)
    private LocalDateTime createdAt;
    @Enumerated(EnumType.STRING)
    private ImageStage stage;         // null = ảnh cũ, coi như INTAKE
    @ManyToOne(fetch = FetchType.LAZY) private Order order;
}
