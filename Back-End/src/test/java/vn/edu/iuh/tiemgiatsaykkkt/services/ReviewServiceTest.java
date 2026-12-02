package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.ReviewRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ReviewResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Customer;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.entities.OrderDetail;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Review;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.CustomerRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.OrderRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.ReviewRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ReviewServiceTest {

    @Mock
    private ReviewRepository reviewRepository;

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private CustomerRepository customerRepository;

    @InjectMocks
    private ReviewService reviewService;

    @Test
    void findAll_traDuDanhGia_keCaDanhGiaDaAn() {
        Review r1 = buildReview(1L, 5, "Rất sạch", false);
        Review r2 = buildReview(2L, 1, "Rách áo (spam)", true);

        when(reviewRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(r1, r2));

        List<ReviewResponse> result = reviewService.findAll();

        assertEquals(2, result.size());
        assertFalse(result.get(0).isHidden());
        assertTrue(result.get(1).isHidden());
        assertEquals("Rất sạch", result.get(0).getComment());
        assertEquals("Rách áo (spam)", result.get(1).getComment());
    }

    @Test
    void findByCustomer_chiTraDanhGiaCuaDungKhachDo() {
        Review r1 = buildReview(1L, 5, "Dịch vụ tốt", false);
        Customer customer = new Customer();
        customer.setId(10L);
        customer.setName("Nguyễn Văn A");
        r1.setCustomer(customer);

        when(reviewRepository.findByCustomerIdOrderByCreatedAtDesc(10L)).thenReturn(List.of(r1));

        List<ReviewResponse> result = reviewService.findByCustomer(10L);

        assertEquals(1, result.size());
        assertEquals(10L, result.get(0).getCustomerId());
        assertEquals("Nguyễn Văn A", result.get(0).getCustomerName());
        verify(reviewRepository, times(1)).findByCustomerIdOrderByCreatedAtDesc(10L);
    }

    @Test
    void toggleHidden_dangHienThiAn() {
        Review review = buildReview(1L, 4, "Tốt", false);
        when(reviewRepository.findById(1L)).thenReturn(Optional.of(review));
        when(reviewRepository.save(any(Review.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ReviewResponse response = reviewService.toggleHidden(1L);

        assertNotNull(response);
        assertTrue(response.isHidden());
        assertTrue(review.getHidden());
        verify(reviewRepository, times(1)).save(review);
    }

    @Test
    void toggleHidden_dangAnThiHienLai() {
        Review review = buildReview(1L, 2, "Bình luận vi phạm", true);
        when(reviewRepository.findById(1L)).thenReturn(Optional.of(review));
        when(reviewRepository.save(any(Review.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ReviewResponse response = reviewService.toggleHidden(1L);

        assertNotNull(response);
        assertFalse(response.isHidden());
        assertFalse(review.getHidden());
        verify(reviewRepository, times(1)).save(review);
    }

    @Test
    void toggleHidden_idKhongTonTai_traVeNull() {
        when(reviewRepository.findById(999L)).thenReturn(Optional.empty());

        ReviewResponse response = reviewService.toggleHidden(999L);

        assertNull(response);
        verify(reviewRepository, never()).save(any());
    }

    @Test
    void create_thanhCongKhiDonHoanThanhVaDungKhach() {
        Customer customer = new Customer();
        customer.setId(5L);
        customer.setName("Trần Thị B");

        Order order = new Order();
        order.setId(100L);
        order.setStatus(OrderStatus.COMPLETED);
        order.setCustomer(customer);

        ReviewRequest request = new ReviewRequest();
        request.setOrderId(100L);
        request.setCustomerId(5L);
        request.setRating(5);
        request.setComment("Quần áo thơm phức");

        when(orderRepository.findById(100L)).thenReturn(Optional.of(order));
        when(customerRepository.findById(5L)).thenReturn(Optional.of(customer));
        when(reviewRepository.existsByOrderId(100L)).thenReturn(false);
        when(reviewRepository.save(any(Review.class))).thenAnswer(invocation -> {
            Review r = invocation.getArgument(0);
            r.setId(1L);
            return r;
        });

        ReviewResponse response = reviewService.create(request);

        assertNotNull(response);
        assertEquals(5, response.getRating());
        assertEquals("Quần áo thơm phức", response.getComment());
        assertEquals(100L, response.getOrderId());
        assertEquals(5L, response.getCustomerId());
        verify(reviewRepository, times(1)).save(any(Review.class));
    }

    @Test
    void create_thatBaiKhiDonChuaHoanThanh() {
        Customer customer = new Customer();
        customer.setId(5L);

        Order order = new Order();
        order.setId(101L);
        order.setStatus(OrderStatus.PROCESSING);
        order.setCustomer(customer);

        ReviewRequest request = new ReviewRequest();
        request.setOrderId(101L);
        request.setCustomerId(5L);
        request.setRating(4);

        when(orderRepository.findById(101L)).thenReturn(Optional.of(order));
        when(customerRepository.findById(5L)).thenReturn(Optional.of(customer));

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> reviewService.create(request));
        assertEquals("Chỉ được đánh giá đơn hàng đã hoàn thành", ex.getMessage());
        verify(reviewRepository, never()).save(any());
    }

    @Test
    void create_thatBaiKhiDonKhongThuocVeKhachHang() {
        Customer customer1 = new Customer();
        customer1.setId(5L);

        Customer customer2 = new Customer();
        customer2.setId(6L);

        Order order = new Order();
        order.setId(102L);
        order.setStatus(OrderStatus.COMPLETED);
        order.setCustomer(customer2);

        ReviewRequest request = new ReviewRequest();
        request.setOrderId(102L);
        request.setCustomerId(5L);
        request.setRating(4);

        when(orderRepository.findById(102L)).thenReturn(Optional.of(order));
        when(customerRepository.findById(5L)).thenReturn(Optional.of(customer1));

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> reviewService.create(request));
        assertEquals("Bạn chỉ được đánh giá đơn hàng của chính mình", ex.getMessage());
        verify(reviewRepository, never()).save(any());
    }

    @Test
    void create_thatBaiKhiDonDaDuocDanhGia() {
        Customer customer = new Customer();
        customer.setId(5L);

        Order order = new Order();
        order.setId(103L);
        order.setStatus(OrderStatus.COMPLETED);
        order.setCustomer(customer);

        ReviewRequest request = new ReviewRequest();
        request.setOrderId(103L);
        request.setCustomerId(5L);
        request.setRating(5);

        when(orderRepository.findById(103L)).thenReturn(Optional.of(order));
        when(customerRepository.findById(5L)).thenReturn(Optional.of(customer));
        when(reviewRepository.existsByOrderId(103L)).thenReturn(true);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> reviewService.create(request));
        assertEquals("Đơn hàng này đã được đánh giá rồi", ex.getMessage());
        verify(reviewRepository, never()).save(any());
    }

    @Test
    void findByService_anDanhGiaBiAnVaAnSoDienThoai() {
        Customer customer = new Customer();
        customer.setId(1L);
        customer.setName("Khách VIP");
        customer.setPhoneNumber("0901234567");

        Review r1 = buildReview(1L, 5, "Dịch vụ tuyệt vời", false);
        r1.setCustomer(customer);

        Review r2 = buildReview(2L, 1, "Spam tiêu cực", true);
        r2.setCustomer(customer);

        when(reviewRepository.findByServiceId(20L)).thenReturn(List.of(r1, r2));

        List<ReviewResponse> result = reviewService.findByService(20L);

        assertEquals(1, result.size());
        assertEquals("Dịch vụ tuyệt vời", result.get(0).getComment());
        assertNull(result.get(0).getCustomerPhone());
        assertNull(result.get(0).getCustomerId());
        assertEquals("K**** VIP", result.get(0).getCustomerName());
    }

    private Review buildReview(Long id, int rating, String comment, Boolean hidden) {
        Review review = new Review();
        review.setId(id);
        review.setRating(rating);
        review.setComment(comment);
        review.setHidden(hidden);
        review.setCreatedAt(LocalDateTime.now());
        return review;
    }
}
