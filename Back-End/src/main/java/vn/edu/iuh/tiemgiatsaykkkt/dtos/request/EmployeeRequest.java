package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import lombok.Getter;
import lombok.Setter;
import vn.edu.iuh.tiemgiatsaykkkt.enums.WorkShift;
import vn.edu.iuh.tiemgiatsaykkkt.enums.WorkStatus;
import java.time.LocalDate;

@Getter
@Setter
public class EmployeeRequest {
    private String email;
    private String password;
    private String phoneNumber;
    private String name;
    private LocalDate dateOfBirth;
    private Boolean active;
    private LocalDate joinDate;
    private String address;
    private WorkStatus workStatus;
    private WorkShift shift;
    private Long roleId;
}
