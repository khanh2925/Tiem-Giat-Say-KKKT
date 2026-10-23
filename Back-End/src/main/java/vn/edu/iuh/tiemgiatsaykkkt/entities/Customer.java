package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import java.util.List;

@Entity
public class Customer extends User {
    @OneToMany(mappedBy = "customer")
    private List<Address> addresses;

    public Customer() {
    }

    public List<Address> getAddresses() {
        return addresses;
    }

    public void setAddresses(List<Address> addresses) {
        this.addresses = addresses;
    }
}
