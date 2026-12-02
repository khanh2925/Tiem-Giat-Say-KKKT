package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.OrderResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliveryAssignment;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Employee;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.enums.DeliveryStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.orderlog.OrderLogService;
import vn.edu.iuh.tiemgiatsaykkkt.tracking.UserEventService;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.*;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

// R15 giữ đồ tối đa 30 ngày, R16 lấy hụt 2 lần thì huỷ đơn, R17 đã giặt thì không huỷ
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class QuyTacGiuDoTest {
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
    @Mock DeliveryImageRepository deliveryImageRepository;
    @Mock PaymentMethodRepository paymentMethodRepository;
    @Mock UserEventService userEventService;
    @Mock OrderLogService orderLog;
    @InjectMocks OrderService orderService;
    @InjectMocks DeliveryAssignmentService deliveryService;

    private Order don(OrderStatus status) {
        Order o = new Order();
        o.setId(60L);
        o.setStatus(status);
        when(orderRepository.findById(60L)).thenReturn(Optional.of(o));
        when(orderRepository.save(any(Order.class))).thenAnswer(i -> i.getArgument(0));
        return o;
    }

    @Test
    void daGiatThiKhongHuyDuoc() {
        for (OrderStatus st : new OrderStatus[]{OrderStatus.PROCESSING, OrderStatus.READY_FOR_PICKUP, OrderStatus.FAILED}) {
            don(st);
            IllegalArgumentException e = assertThrows(IllegalArgumentException.class,
                    () -> orderService.updateStatus(60L, OrderStatus.CANCELLED));
            assertTrue(e.getMessage().startsWith("Đồ đã giặt, không hủy được đơn"), st + ": " + e.getMessage());
        }
    }

    @Test
    void dangKiemDoVanHuyDuoc() {
        Order o = don(OrderStatus.PENDING_PAYMENT);
        orderService.updateStatus(60L, OrderStatus.CANCELLED);
        assertEquals(OrderStatus.CANCELLED, o.getStatus());
    }

    @Test
    void giatXongThiBatDauDemNgayGiuDo() {
        Order o = don(OrderStatus.PROCESSING);
        OrderResponse r = orderService.updateStatus(60L, OrderStatus.READY_FOR_PICKUP);
        assertNotNull(o.getReadyDate());
        assertEquals(0, r.getWaitingDays());
        assertFalse(r.isOverdue());
    }

    @Test
    void quaBaMuoiNgayThiQuaHan() {
        Order o = don(OrderStatus.READY_FOR_PICKUP);
        o.setReadyDate(LocalDateTime.now().minusDays(31));
        OrderResponse r = orderService.findById(60L);
        assertEquals(31, r.getWaitingDays());
        assertTrue(r.isOverdue());
        o.setReadyDate(LocalDateTime.now().minusDays(30));
        assertFalse(orderService.findById(60L).isOverdue());
    }

    private DeliveryAssignment luotLay(Order o) {
        Employee ship = new Employee();
        ship.setId(5L);
        DeliveryAssignment a = new DeliveryAssignment();
        a.setId(9L);
        a.setOrder(o);
        a.setDeliveryStaff(ship);
        a.setAssignmentType("PICKUP");
        a.setDeliveryStatus(DeliveryStatus.DELIVERING);
        when(deliveryAssignmentRepository.findByIdForUpdate(9L)).thenReturn(Optional.of(a));
        when(orderRepository.findByIdForUpdate(o.getId())).thenReturn(Optional.of(o));
        when(deliveryAssignmentRepository.save(any(DeliveryAssignment.class))).thenAnswer(i -> i.getArgument(0));
        return a;
    }

    private vn.edu.iuh.tiemgiatsaykkkt.dtos.request.DeliveryFailRequest lyDo() {
        var req = new vn.edu.iuh.tiemgiatsaykkkt.dtos.request.DeliveryFailRequest();
        req.setReason("Không gặp khách");
        return req;
    }

    @Test
    void layHutLanMotThiVanChoLay() {
        Order o = don(OrderStatus.PENDING);
        luotLay(o);
        when(deliveryAssignmentRepository.countByOrderIdAndAssignmentTypeAndDeliveryStatus(60L, "PICKUP", DeliveryStatus.FAILED)).thenReturn(0L);
        deliveryService.reportFailure(9L, 5L, lyDo());
        assertEquals(OrderStatus.PENDING, o.getStatus());
    }

    @Test
    void layHutLanHaiThiHuyDon() {
        Order o = don(OrderStatus.PENDING);
        DeliveryAssignment a = luotLay(o);
        when(deliveryAssignmentRepository.countByOrderIdAndAssignmentTypeAndDeliveryStatus(60L, "PICKUP", DeliveryStatus.FAILED)).thenReturn(1L);
        deliveryService.reportFailure(9L, 5L, lyDo());
        assertEquals(OrderStatus.CANCELLED, o.getStatus());
        assertEquals(DeliveryStatus.FAILED, a.getDeliveryStatus());
    }
}
