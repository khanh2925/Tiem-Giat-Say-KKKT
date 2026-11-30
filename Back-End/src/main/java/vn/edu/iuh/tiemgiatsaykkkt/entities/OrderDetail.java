package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
public class OrderDetail {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private double quantity;
    private double unitPrice;
    private String itemCondition;
    @ManyToOne(fetch = FetchType.LAZY) private Order order;
    @ManyToOne(fetch = FetchType.LAZY) private Service service;
}
