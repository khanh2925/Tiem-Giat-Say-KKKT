package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalTime;

@Getter
@AllArgsConstructor
public class DeliverySessionResponse {
    private final Long id;
    private final String name;
    private final LocalTime startTime;
    private final LocalTime endTime;
    private final Boolean isActive;
}
