package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@Entity
public class Review {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @OneToOne(fetch = FetchType.LAZY) private Order order;
    @ManyToOne(fetch = FetchType.LAZY) private Customer customer;
    private int rating;
    private String comment;
    private LocalDateTime createdAt;
    private Boolean hidden;   // quản lý ẩn vì vi phạm (spam, ngôn từ xấu): khách khác không thấy. null = đang hiện
}
