package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ServiceRequest {
    private String name;
    private String description;
    private Double price;
    private String unit;
    private Long categoryId;
    private String imageUrl;
    private Boolean isActive;
}
