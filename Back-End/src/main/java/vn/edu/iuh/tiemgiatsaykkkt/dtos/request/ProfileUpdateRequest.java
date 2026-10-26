package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import java.time.LocalDate;

public class ProfileUpdateRequest {
    private String password;
    private String phoneNumber;
    private String name;
    private LocalDate dateOfBirth;

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
    public String getPhoneNumber() { return phoneNumber; }
    public void setPhoneNumber(String phoneNumber) { this.phoneNumber = phoneNumber; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }
}
