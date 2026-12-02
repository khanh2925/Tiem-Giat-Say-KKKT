package vn.edu.iuh.tiemgiatsaykkkt.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.ReviewRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ReviewResponse;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ReviewServiceStatsResponse;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ServiceReviewStatResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Customer;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.entities.OrderDetail;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Review;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.CustomerRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.OrderRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.ReviewRepository;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

// Đánh giá đơn hàng: khách chỉ đánh giá đơn đã hoàn thành của chính mình, mỗi đơn 1 lần
@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final OrderRepository orderRepository;
    private final CustomerRepository customerRepository;

    @Transactional(readOnly = true)
    public List<ReviewResponse> findAll() {
        return toResponseList(reviewRepository.findAllByOrderByCreatedAtDesc());
    }

    /**
     * Thống kê Top 5 dịch vụ tốt nhất (avg >= 4.0) và Top 5 dịch vụ cần cải thiện
     * (avg < 3.5 hoặc avg < 4.0 nhưng có đánh giá 1-2 sao) từ các đánh giá đang hiển thị.
     */
    @Transactional(readOnly = true)
    public ReviewServiceStatsResponse getServiceStats() {
        Map<Long, ServiceStatAccumulator> accByService = new LinkedHashMap<>();
        for (Review review : reviewRepository.findVisibleWithServices()) {
            if (Boolean.TRUE.equals(review.getHidden()) || review.getOrder() == null
                    || review.getOrder().getOrderDetails() == null) {
                continue;
            }
            Set<Long> seenInOrder = new HashSet<>();
            for (OrderDetail detail : review.getOrder().getOrderDetails()) {
                if (detail.getService() == null || detail.getService().getId() == null) continue;
                Long serviceId = detail.getService().getId();
                if (!seenInOrder.add(serviceId)) continue;
                accByService
                        .computeIfAbsent(serviceId, id -> new ServiceStatAccumulator(id, detail.getService().getName()))
                        .add(review.getRating());
            }
        }

        List<ServiceStatAccumulator> all = new ArrayList<>(accByService.values());

        List<ServiceReviewStatResponse> best = all.stream()
                .filter(s -> s.rawAvg() >= 4.0)
                .sorted(Comparator.comparingDouble(ServiceStatAccumulator::rawAvg).reversed()
                        .thenComparing(Comparator.comparingLong(ServiceStatAccumulator::getTotalReviews).reversed())
                        .thenComparing(ServiceStatAccumulator::getServiceName, String.CASE_INSENSITIVE_ORDER))
                .limit(5)
                .map(ServiceStatAccumulator::toResponse)
                .toList();

        List<ServiceReviewStatResponse> needImprovement = all.stream()
                .filter(s -> s.rawAvg() < 3.5 || (s.rawAvg() < 4.0 && s.getLowReviews() > 0))
                .sorted(Comparator.comparingDouble(ServiceStatAccumulator::rawAvg)
                        .thenComparing(Comparator.comparingLong(ServiceStatAccumulator::getLowReviews).reversed())
                        .thenComparing(Comparator.comparingLong(ServiceStatAccumulator::getTotalReviews).reversed())
                        .thenComparing(ServiceStatAccumulator::getServiceName, String.CASE_INSENSITIVE_ORDER))
                .limit(5)
                .map(ServiceStatAccumulator::toResponse)
                .toList();

        return new ReviewServiceStatsResponse(best, needImprovement);
    }

    private static final class ServiceStatAccumulator {
        private final Long serviceId;
        private final String serviceName;
        private long sumRating;
        private long totalReviews;
        private long lowReviews;

        private ServiceStatAccumulator(Long serviceId, String serviceName) {
            this.serviceId = serviceId;
            this.serviceName = serviceName;
        }

        private void add(int rating) {
            sumRating += rating;
            totalReviews++;
            if (rating <= 2) lowReviews++;
        }

        private double rawAvg() {
            return totalReviews == 0 ? 0.0 : (double) sumRating / totalReviews;
        }

        private long getTotalReviews() {
            return totalReviews;
        }

        private long getLowReviews() {
            return lowReviews;
        }

        private String getServiceName() {
            return serviceName != null ? serviceName : "";
        }

        private ServiceReviewStatResponse toResponse() {
            double rounded = Math.round(rawAvg() * 100.0) / 100.0;
            return new ServiceReviewStatResponse(serviceId, serviceName, rounded, totalReviews, lowReviews);
        }
    }

    @Transactional(readOnly = true)
    public List<ReviewResponse> findByCustomer(Long customerId) {
        return toResponseList(reviewRepository.findByCustomerIdOrderByCreatedAtDesc(customerId));
    }

    // Đánh giá công khai theo dịch vụ: ẩn SĐT, customerId và che tên khách
    @Transactional(readOnly = true)
    public List<ReviewResponse> findByService(Long serviceId) {
        // Trang công khai: bỏ đánh giá đã bị ẩn
        List<ReviewResponse> list = toResponseList(reviewRepository.findByServiceId(serviceId).stream()
                .filter(r -> !Boolean.TRUE.equals(r.getHidden())).toList());
        list.forEach(r -> {
            r.setCustomerPhone(null);
            r.setCustomerId(null);
            r.setCustomerName(OrderService.maskName(r.getCustomerName()));
        });
        return list;
    }

    @Transactional
    public ReviewResponse create(ReviewRequest request) {
        if (request.getOrderId() == null) {
            throw new IllegalArgumentException("Thiếu mã đơn hàng");
        }
        if (request.getCustomerId() == null) {
            throw new IllegalArgumentException("Thiếu mã khách hàng");
        }
        if (request.getRating() == null || request.getRating() < 1 || request.getRating() > 5) {
            throw new IllegalArgumentException("Số sao phải từ 1 đến 5");
        }

        Order order = orderRepository.findById(request.getOrderId()).orElse(null);
        if (order == null) {
            throw new IllegalArgumentException("Không tìm thấy đơn hàng id = " + request.getOrderId());
        }
        Customer customer = customerRepository.findById(request.getCustomerId()).orElse(null);
        if (customer == null) {
            throw new IllegalArgumentException("Không tìm thấy khách hàng id = " + request.getCustomerId());
        }
        if (order.getCustomer() == null || !customer.getId().equals(order.getCustomer().getId())) {
            throw new IllegalArgumentException("Bạn chỉ được đánh giá đơn hàng của chính mình");
        }
        if (order.getStatus() != OrderStatus.COMPLETED) {
            throw new IllegalArgumentException("Chỉ được đánh giá đơn hàng đã hoàn thành");
        }
        if (reviewRepository.existsByOrderId(order.getId())) {
            throw new IllegalArgumentException("Đơn hàng này đã được đánh giá rồi");
        }

        Review review = new Review();
        review.setOrder(order);
        review.setCustomer(customer);
        review.setRating(request.getRating());
        review.setComment(request.getComment() != null ? request.getComment().trim() : null);
        review.setCreatedAt(LocalDateTime.now());

        return toResponse(reviewRepository.save(review));
    }

    // Ẩn / hiện lại 1 đánh giá (UC18). Trả về null nếu không có đánh giá này
    @Transactional
    public ReviewResponse toggleHidden(Long id) {
        Review review = reviewRepository.findById(id).orElse(null);
        if (review == null) {
            return null;
        }
        review.setHidden(!Boolean.TRUE.equals(review.getHidden()));
        return toResponse(reviewRepository.save(review));
    }

    private ReviewResponse toResponse(Review review) {
        ReviewResponse res = new ReviewResponse();
        res.setId(review.getId());
        res.setRating(review.getRating());
        res.setComment(review.getComment());
        res.setCreatedAt(review.getCreatedAt());
        res.setHidden(Boolean.TRUE.equals(review.getHidden()));

        Customer customer = review.getCustomer();
        if (customer != null) {
            res.setCustomerId(customer.getId());
            res.setCustomerName(customer.getName());
            res.setCustomerPhone(customer.getPhoneNumber());
        }

        Order order = review.getOrder();
        if (order != null) {
            res.setOrderId(order.getId());
            // Gom tên các dịch vụ trong đơn, bỏ trùng, nối bằng ", "
            Set<String> names = new LinkedHashSet<>();
            if (order.getOrderDetails() != null) {
                for (OrderDetail d : order.getOrderDetails()) {
                    if (d.getService() != null && d.getService().getName() != null) {
                        names.add(d.getService().getName());
                    }
                }
            }
            res.setServiceSummary(String.join(", ", names));
        }
        return res;
    }

    private List<ReviewResponse> toResponseList(List<Review> reviews) {
        List<ReviewResponse> list = new ArrayList<>();
        for (Review r : reviews) {
            list.add(toResponse(r));
        }
        return list;
    }
}
