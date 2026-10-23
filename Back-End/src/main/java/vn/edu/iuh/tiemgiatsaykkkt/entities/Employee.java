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

    public Employee() {
    }

    public LocalDate getJoinDate() {
        return joinDate;
    }

    public void setJoinDate(LocalDate joinDate) {
        this.joinDate = joinDate;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public WorkStatus getWorkStatus() {
        return workStatus;
    }

    public void setWorkStatus(WorkStatus workStatus) {
        this.workStatus = workStatus;
    }

    public WorkShift getShift() {
        return shift;
    }

    public void setShift(WorkShift shift) {
        this.shift = shift;
    }

    public Role getRole() {
        return role;
    }

    public void setRole(Role role) {
        this.role = role;
    }
}
