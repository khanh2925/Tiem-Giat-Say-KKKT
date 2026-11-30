package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.OrderResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Customer;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.exceptions.ResourceNotFoundException;
import vn.edu.iuh.tiemgiatsaykkkt.orderlog.OrderLogService;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.*;
import vn.edu.iuh.tiemgiatsaykkkt.tracking.UserEventService;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

// Tra cứu đơn công khai (mã đơn + SĐT): người lạ chỉ thấy bản đã che, chủ đơn đăng nhập thấy đầy đủ
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class TraCuuCongKhaiTest {
    @Mock OrderRepository orderRepository;
    @Mock OrderDetailRepository orderDetailRepository;
    @Mock OrderImageRepository orderImageRepository;
    @Mock PaymentRepository paymentRepository;
    @Mock ServiceRepository serviceRepository;
    @Mock CustomerRepository customerRepository;
    @Mock EmployeeRepository employeeRepository;
    @Mock DeliveryAreaRepository deliveryAreaRepository;
    @Mock PromotionRepository promotionRepository;
    @Mock DeliveryAssignmentRepository deliveryAssignmentRepository;
    @Mock DeliverySessionRepository deliverySessionRepository;
    @Mock UserEventService userEventService;
    @Mock OrderLogService orderLog;
    @InjectMocks OrderService orderService;

    @BeforeEach
    void donCuaAn() {
        Customer an = new Customer();
        an.setId(1L);
        Order o = new Order();
        o.setId(60L); o.setStatus(OrderStatus.PROCESSING); o.setCustomer(an);
        o.setCustomerName("Nguyễn Văn An"); o.setCustomerPhone("0901000001");
        o.setReceiverStreet("12 Nguyễn Văn Lượng"); o.setNote("Áo trắng có vết ố");
        o.setTotalPrice(90000.0);
        when(orderRepository.findById(60L)).thenReturn(Optional.of(o));
    }

    @Test
    void nguoiLaChiThayBanDaChe() {
        OrderResponse r = orderService.lookup(60L, "0901 000 001", null);
        assertTrue(r.isMasked());
        assertEquals("N***** V** An", r.getCustomerName());
        assertNull(r.getCustomerPhone());
        assertNull(r.getReceiverStreet());
        assertNull(r.getNote());
        assertEquals(0, r.getTotalPrice());
        assertEquals(OrderStatus.PROCESSING, r.getStatus());   // tiến độ đơn vẫn xem được
    }

    @Test
    void khachKhacDangNhapCungChiThayBanDaChe() {
        assertTrue(orderService.lookup(60L, "0901000001", 2L).isMasked());
    }

    @Test
    void chuDonDangNhapThayDayDu() {
        OrderResponse r = orderService.lookup(60L, "0901000001", 1L);
        assertFalse(r.isMasked());
        assertEquals("Nguyễn Văn An", r.getCustomerName());
        assertEquals(90000, r.getTotalPrice());
    }

    @Test
    void saiSoDienThoaiThiKhongThay() {
        assertThrows(ResourceNotFoundException.class, () -> orderService.lookup(60L, "0901000002", null));
    }

    @Test
    void cheTen() {
        assertEquals("H**** T** Thanh", OrderService.maskName("Huỳnh Thị Thanh"));   // giữ chữ đầu mỗi từ + tên gọi
        assertEquals("A*", OrderService.maskName("An"));
        assertNull(OrderService.maskName(" "));
    }
}
