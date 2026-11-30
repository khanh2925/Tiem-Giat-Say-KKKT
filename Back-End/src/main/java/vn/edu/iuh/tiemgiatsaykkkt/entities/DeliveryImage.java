package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
public class DeliveryImage {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(columnDefinition = "LONGTEXT")   // chứa được ảnh dạng dataURL (base64) chụp từ điện thoại
    private String imgUrl;
    @ManyToOne(fetch = FetchType.LAZY) private DeliveryAssignment deliveryAssignment;
}
