package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import vn.edu.iuh.tiemgiatsaykkkt.enums.*;
import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@Entity
public class Employee extends User {
    private LocalDate joinDate;
    private String address;
    @Enumerated(EnumType.STRING) private WorkStatus workStatus;
    @Enumerated(EnumType.STRING) private WorkShift shift;
    @ManyToOne(fetch = FetchType.LAZY) private Role role;
}
