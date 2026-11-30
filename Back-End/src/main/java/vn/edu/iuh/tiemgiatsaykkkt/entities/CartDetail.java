package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
public class CartDetail {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private double quantity;   // số kg hoặc số món dự kiến
    @ManyToOne(fetch = FetchType.LAZY) private Cart cart;
    @ManyToOne(fetch = FetchType.LAZY) private Service service;
}
