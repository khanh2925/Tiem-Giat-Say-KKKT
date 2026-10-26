package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
public class Address {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String address;     // số nhà, tên đường
    private Boolean isDefault;
    @ManyToOne private Customer customer;
    @ManyToOne private DeliveryArea deliveryArea;
}
