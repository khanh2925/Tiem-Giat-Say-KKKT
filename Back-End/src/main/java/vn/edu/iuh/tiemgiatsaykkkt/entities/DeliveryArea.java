package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;

// Khu vực giao nhận (các phường gần tiệm) + phí mỗi lượt
@Entity
public class DeliveryArea {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;
    private double feePerTurn;
    private boolean isActive;

    public DeliveryArea() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public double getFeePerTurn() {
        return feePerTurn;
    }

    public void setFeePerTurn(double feePerTurn) {
        this.feePerTurn = feePerTurn;
    }

    public boolean getIsActive() {
        return isActive;
    }

    public void setIsActive(boolean isActive) {
        this.isActive = isActive;
    }
}
