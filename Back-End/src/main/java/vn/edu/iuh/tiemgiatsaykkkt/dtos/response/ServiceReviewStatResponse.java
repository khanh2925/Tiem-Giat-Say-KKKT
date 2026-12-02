package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ServiceReviewStatResponse {
    private Long serviceId;
    private String serviceName;
    private double avgRating;
    private long totalReviews;
    private long lowReviews;   // số lượt đánh giá 1-2 sao
}
