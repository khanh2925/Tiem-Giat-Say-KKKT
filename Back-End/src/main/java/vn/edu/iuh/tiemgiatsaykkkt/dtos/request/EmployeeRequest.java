package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import vn.edu.iuh.tiemgiatsaykkkt.enums.WorkShift;
import vn.edu.iuh.tiemgiatsaykkkt.enums.WorkStatus;
import java.time.LocalDate;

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

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
    public String getPhoneNumber() { return phoneNumber; }
    public void setPhoneNumber(String phoneNumber) { this.phoneNumber = phoneNumber; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }
    public Boolean getActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }
    public LocalDate getJoinDate() { return joinDate; }
    public void setJoinDate(LocalDate joinDate) { this.joinDate = joinDate; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public WorkStatus getWorkStatus() { return workStatus; }
    public void setWorkStatus(WorkStatus workStatus) { this.workStatus = workStatus; }
    public WorkShift getShift() { return shift; }
    public void setShift(WorkShift shift) { this.shift = shift; }
    public Long getRoleId() { return roleId; }
    public void setRoleId(Long roleId) { this.roleId = roleId; }
}
