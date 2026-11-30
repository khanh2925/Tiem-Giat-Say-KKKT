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
@Table(
        name = "cart",
        uniqueConstraints = @UniqueConstraint(name = "uk_cart_customer", columnNames = "customer_id")
)
public class Cart {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @OneToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "customer_id", nullable = false) private Customer customer;
    @OneToMany(mappedBy = "cart") private List<CartDetail> cartDetails;
}
