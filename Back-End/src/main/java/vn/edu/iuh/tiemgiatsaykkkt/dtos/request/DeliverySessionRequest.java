package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalTime;

@Getter
@Setter
public class DeliverySessionRequest {
    private String name;
    private LocalTime startTime;
    private LocalTime endTime;
    private Boolean isActive = false;
}
