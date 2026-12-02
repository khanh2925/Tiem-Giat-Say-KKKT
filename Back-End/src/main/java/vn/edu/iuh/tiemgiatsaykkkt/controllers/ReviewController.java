package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.ReviewRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ReviewResponse;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ReviewServiceStatsResponse;
import vn.edu.iuh.tiemgiatsaykkkt.services.ReviewService;
import java.util.Optional;
import vn.edu.iuh.tiemgiatsaykkkt.security.CurrentUser;

import java.util.List;

@RestController
@RequestMapping("/api/reviews")
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService service;
    private final CurrentUser me;   // người đang đăng nhập (kiểm dữ liệu của mình)

    // GET /api/reviews : toàn bộ đánh giá, mới nhất trước (cho Admin)
    @GetMapping
    public List<ReviewResponse> getAll() {
        return service.findAll();
    }

    // GET /api/reviews/service-stats : top 5 dịch vụ tốt nhất và cần cải thiện (cho Admin)
    @GetMapping("/service-stats")
    public ReviewServiceStatsResponse getServiceStats() {
        return service.getServiceStats();
    }

    // GET /api/reviews/customer/5 : đánh giá của 1 khách
    @GetMapping("/customer/{customerId}")
    public List<ReviewResponse> getByCustomer(@PathVariable Long customerId) {
        me.checkCustomer(customerId);
        return service.findByCustomer(customerId);
    }

    // GET /api/reviews/service/3 : đánh giá của các đơn có dịch vụ này (trang chi tiết dịch vụ)
    @GetMapping("/service/{serviceId}")
    public List<ReviewResponse> getByService(@PathVariable Long serviceId) {
        return service.findByService(serviceId);
    }

    // POST /api/reviews : khách đánh giá đơn đã hoàn thành
    @PostMapping
    public ResponseEntity<?> create(@Valid @RequestBody ReviewRequest request) {
        me.checkOwner(request.getCustomerId());
        ReviewResponse created = service.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // PUT /api/reviews/1/toggle-hidden : ẩn đánh giá vi phạm (bấm lần nữa thì hiện lại)
    @PutMapping("/{id}/toggle-hidden")
    public ResponseEntity<ReviewResponse> toggleHidden(@PathVariable Long id) {
        return ResponseEntity.of(Optional.ofNullable(service.toggleHidden(id)));
    }
}
