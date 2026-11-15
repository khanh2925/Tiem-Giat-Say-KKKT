package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import lombok.Getter;
import lombok.Setter;

// Dịch vụ trả cho Front-End (phần Khôi). Không trả entity để khỏi kéo theo category lặp.
@Getter
@Setter
public class ServiceResponse {
    private Long id;
    private String name;
    private String description;
    private double price;
    private String unit;
    private Boolean isActive;
    private Long categoryId;
    private String categoryName;
    private String imageUrl;
}
