package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import vn.edu.iuh.tiemgiatsaykkkt.enums.*;
import java.time.LocalDate;

@Entity
public class Employee extends User {
    private LocalDate joinDate;
    private String address;
    @Enumerated(EnumType.STRING) private WorkStatus workStatus;
    @Enumerated(EnumType.STRING) private WorkShift shift;
    @ManyToOne private Role role;
}
