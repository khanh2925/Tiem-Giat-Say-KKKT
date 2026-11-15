package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import lombok.Getter;
import lombok.Setter;
import com.fasterxml.jackson.annotation.JsonInclude;
import vn.edu.iuh.tiemgiatsaykkkt.enums.WorkShift;
import vn.edu.iuh.tiemgiatsaykkkt.enums.WorkStatus;
import java.time.LocalDate;

@JsonInclude(JsonInclude.Include.NON_NULL)
@Getter
@Setter
public class AccountResponse {
    private Long id;
    private String email;
    private String phoneNumber;
    private String name;
    private LocalDate dateOfBirth;
    private Boolean active;
    private String accountType;
    private LocalDate joinDate;
    private String address;
    private WorkStatus workStatus;
    private WorkShift shift;
    private Long roleId;
    private String roleName;
}
