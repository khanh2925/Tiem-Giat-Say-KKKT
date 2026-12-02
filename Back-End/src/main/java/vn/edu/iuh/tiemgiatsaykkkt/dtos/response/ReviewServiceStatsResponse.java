package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ReviewServiceStatsResponse {
    private List<ServiceReviewStatResponse> bestServices;
    private List<ServiceReviewStatResponse> needImprovementServices;
}
