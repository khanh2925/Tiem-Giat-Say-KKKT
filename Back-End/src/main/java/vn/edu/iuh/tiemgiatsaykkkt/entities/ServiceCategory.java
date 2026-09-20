package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;

@Entity
public class ServiceCategory {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;
}
