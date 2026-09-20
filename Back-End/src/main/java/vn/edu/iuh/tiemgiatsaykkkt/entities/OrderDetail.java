package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;

@Entity
public class OrderDetail {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private double quantity;
    private double unitPrice;
    private String itemCondition;
    @ManyToOne private Order order;
    @ManyToOne private Service service;
}
