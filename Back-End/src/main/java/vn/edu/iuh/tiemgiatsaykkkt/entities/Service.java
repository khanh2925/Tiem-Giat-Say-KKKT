package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
public class Service {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;
    private String description;
    private double price;
    private String unit;
    private Boolean isActive = false;
    @ManyToOne private ServiceCategory category;
    @Column(name = "image_url", length = 500)
    private String imageUrl;        // ảnh minh hoạ (link Pexels trong dữ liệu mẫu)
}
