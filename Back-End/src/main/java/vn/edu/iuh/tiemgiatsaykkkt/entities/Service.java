package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;

@Entity
public class Service {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;
    private String description;
    private double price;
    private String unit;
    private boolean isActive;
    @ManyToOne private ServiceCategory category;
}
