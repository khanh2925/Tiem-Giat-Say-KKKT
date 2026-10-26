package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

// Phương thức thanh toán: Admin thêm/sửa/xóa được (Tiền mặt, Chuyển khoản...)
@Getter
@Setter
@NoArgsConstructor
@Entity
public class PaymentMethod {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;
    private String description;
    private Boolean isActive = false;
}
