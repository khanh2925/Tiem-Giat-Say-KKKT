package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.List;

// Giỏ dịch vụ: mỗi khách hàng có 1 giỏ
@Getter
@Setter
@NoArgsConstructor
@Entity
public class Cart {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @OneToOne(fetch = FetchType.LAZY) @JoinColumn(name = "customer_id") private Customer customer;
    @OneToMany(mappedBy = "cart") private List<CartDetail> cartDetails;
}
