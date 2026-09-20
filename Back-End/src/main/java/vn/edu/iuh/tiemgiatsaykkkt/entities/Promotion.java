package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
public class Promotion {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;
    private LocalDate startDate;
    private LocalDate endDate;
    private Integer kg;
    private Integer discount;
    private Boolean active;
}
