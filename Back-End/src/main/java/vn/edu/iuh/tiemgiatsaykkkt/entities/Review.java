package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
public class Review {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @OneToOne private Order order;
    @ManyToOne private Customer customer;
    private int rating;
    private String comment;
    private LocalDateTime createdAt;
}
