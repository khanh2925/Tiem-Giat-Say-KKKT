package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.OrderItemRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.OrderRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.OrderResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Employee;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.entities.OrderDetail;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Service;
import vn.edu.iuh.tiemgiatsaykkkt.orderlog.OrderLogService;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.*;
import vn.edu.iuh.tiemgiatsaykkkt.tracking.UserEventService;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderServiceTotalTest {
    @Mock private OrderRepository orderRepository;
    @Mock private OrderDetailRepository orderDetailRepository;
    @Mock private OrderImageRepository orderImageRepository;
    @Mock private CustomerRepository customerRepository;
    @Mock private EmployeeRepository employeeRepository;
    @Mock private ServiceRepository serviceRepository;
    @Mock private PromotionRepository promotionRepository;
    @Mock private DeliveryAreaRepository deliveryAreaRepository;
    @Mock private DeliverySessionRepository deliverySessionRepository;
    @Mock private DeliveryAssignmentRepository deliveryAssignmentRepository;
    @Mock private PaymentRepository paymentRepository;
    @Mock private OrderLogService orderLog;
    @Mock private UserEventService userEventService;
    @InjectMocks private OrderService orderService;

    @Test
    void counterOrderRoundsSubtotalAndTotalToIntegerVnd() {
        Employee staff = new Employee();
        staff.setId(2L);
        staff.setName("Quầy");
        when(employeeRepository.findById(2L)).thenReturn(Optional.of(staff));

        Service s = new Service();
        s.setId(1L);
        s.setName("Giặt sấy thường");
        s.setUnit("KG");
        s.setPrice(15000);
        s.setIsActive(true);
        when(serviceRepository.findById(1L)).thenReturn(Optional.of(s));

        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            if (o.getId() == null) o.setId(1L);
            return o;
        });
        when(orderDetailRepository.save(any(OrderDetail.class))).thenAnswer(inv -> {
            OrderDetail d = inv.getArgument(0);
            d.setId(10L);
            return d;
        });
        when(orderImageRepository.findByOrderId(1L)).thenReturn(List.of());

        OrderRequest req = new OrderRequest();
        req.setReceivingStaffId(2L);
        req.setCustomerName("Khách lẻ");
        req.setCustomerPhone("0901234567");
        req.setIsDelivery(false);
        OrderItemRequest item = new OrderItemRequest();
        item.setServiceId(1L);
        item.setQuantity(4.1);
        req.setItems(List.of(item));

        OrderResponse res = orderService.createCounterOrder(req);
        assertEquals(61500.0, res.getTotalPrice());
        assertEquals(61500.0, res.getItems().get(0).getSubtotal());
    }
}
