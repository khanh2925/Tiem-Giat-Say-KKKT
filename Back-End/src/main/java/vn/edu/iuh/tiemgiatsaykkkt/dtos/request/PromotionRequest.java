package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import lombok.Getter;
import lombok.Setter;
import java.time.LocalDate;

@Getter
@Setter
public class PromotionRequest {
    private String name;
    private LocalDate startDate;
    private LocalDate endDate;
    private Integer kg;
    private Integer discount;
    private Boolean active;
}
