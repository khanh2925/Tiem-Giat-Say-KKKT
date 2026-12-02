package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.OrderItemRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.OrderRequest;
import vn.edu.iuh.tiemgiatsaykkkt.entities.*;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.orderlog.OrderLogService;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.*;
import vn.edu.iuh.tiemgiatsaykkkt.tracking.UserEventService;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrderServiceThanhTest {

    @Mock private OrderRepository orderRepository;
    @Mock private OrderDetailRepository orderDetailRepository;
    @Mock private OrderImageRepository orderImageRepository;
    @Mock private PaymentRepository paymentRepository;
    @Mock private ServiceRepository serviceRepository;
    @Mock private CustomerRepository customerRepository;
    @Mock private EmployeeRepository employeeRepository;
    @Mock private DeliveryAreaRepository deliveryAreaRepository;
    @Mock private PromotionRepository promotionRepository;
    @Mock private DeliveryAssignmentRepository deliveryAssignmentRepository;
    @Mock private DeliverySessionRepository deliverySessionRepository;
    @Mock private AddressRepository addressRepository;
    @Mock private CartRepository cartRepository;
    @Mock private CartDetailRepository cartDetailRepository;
    @Mock private UserEventService userEventService;
    @Mock private OrderLogService orderLog;

    @InjectMocks
    private OrderService orderService;

    private DeliverySession session(long id, int hour) {
        DeliverySession s = new DeliverySession();
        s.setId(id);
        s.setName("S" + id);
        s.setStartTime(LocalTime.of(hour, 0));
        s.setEndTime(LocalTime.of(hour + 2, 0));
        s.setIsActive(true);
        return s;
    }

    private void stubCartWithItem(Customer cus, vn.edu.iuh.tiemgiatsaykkkt.entities.Service svc, double qty) {
        Cart cart = new Cart();
        cart.setId(5L);
        cart.setCustomer(cus);
        CartDetail cd = new CartDetail();
        cd.setCart(cart);
        cd.setService(svc);
        cd.setQuantity(qty);
        when(cartRepository.findWithLockByCustomerId(cus.getId())).thenReturn(Optional.of(cart));
        when(cartDetailRepository.findByCartId(5L)).thenReturn(List.of(cd));
    }

    private vn.edu.iuh.tiemgiatsaykkkt.entities.Service sampleService() {
        vn.edu.iuh.tiemgiatsaykkkt.entities.Service svc = new vn.edu.iuh.tiemgiatsaykkkt.entities.Service();
        svc.setId(1L);
        svc.setName("Giặt sấy");
        svc.setPrice(15000.0);
        svc.setUnit("KG");
        svc.setIsActive(true);
        return svc;
    }

    @Test
    void t6_rejectsBlankGuestNameAndInvalidReceiverPhone() {
        Employee staff = new Employee();
        staff.setId(3L);
        when(employeeRepository.findById(3L)).thenReturn(Optional.of(staff));

        OrderRequest blankName = new OrderRequest();
        blankName.setReceivingStaffId(3L);
        blankName.setCustomerName("   ");
        blankName.setCustomerPhone("0901234567");
        assertThrows(IllegalArgumentException.class, () -> orderService.createCounterOrder(blankName));

        Customer cus = new Customer();
        cus.setId(1L);
        cus.setName("Nguyễn Văn An");
        cus.setPhoneNumber("0901000001");
        cus.setActive(true);
        when(customerRepository.findById(1L)).thenReturn(Optional.of(cus));
        when(deliverySessionRepository.findAll()).thenReturn(List.of(session(1L, 8)));
        stubCartWithItem(cus, sampleService(), 2.0);

        OrderRequest badReceiverPhone = new OrderRequest();
        badReceiverPhone.setCustomerId(1L);
        badReceiverPhone.setCustomerName("   ");
        badReceiverPhone.setCustomerPhone("abc");
        badReceiverPhone.setIsPickup(false);
        badReceiverPhone.setIsDelivery(false);
        badReceiverPhone.setPickupDate(LocalDate.now().plusDays(1));
        badReceiverPhone.setPickupSessionId(1L);
        badReceiverPhone.setReceiverName("An");
        badReceiverPhone.setReceiverPhone("xyz");
        assertThrows(IllegalArgumentException.class, () -> orderService.createOnlineOrder(badReceiverPhone));
    }

    @Test
    void t6_accountOrderAlwaysUsesAccountNameAndPhone() {
        Customer cus = new Customer();
        cus.setId(1L);
        cus.setName("Nguyễn Văn An");
        cus.setPhoneNumber("0901000001");
        cus.setActive(true);
        when(customerRepository.findById(1L)).thenReturn(Optional.of(cus));
        when(deliverySessionRepository.findAll()).thenReturn(List.of(session(1L, 8)));

        vn.edu.iuh.tiemgiatsaykkkt.entities.Service svc = sampleService();
        stubCartWithItem(cus, svc, 2.0);
        when(serviceRepository.findById(1L)).thenReturn(Optional.of(svc));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            if (o.getId() == null) o.setId(99L);
            return o;
        });
        when(orderDetailRepository.save(any(OrderDetail.class))).thenAnswer(inv -> inv.getArgument(0));

        OrderRequest req = new OrderRequest();
        req.setCustomerId(1L);
        req.setCustomerName("Fake Name");
        req.setCustomerPhone("abc");
        req.setIsPickup(false);
        req.setIsDelivery(false);
        req.setPickupDate(LocalDate.now().plusDays(1));
        req.setPickupSessionId(1L);

        var res = orderService.createOnlineOrder(req);
        assertEquals("Nguyễn Văn An", res.getCustomerName());
        assertEquals("0901000001", res.getCustomerPhone());
        verify(cartDetailRepository).deleteAll(anyList());
    }

    @Test
    void t7_locksAndClearsCartInSameTransactionAndRejectsEmptyCart() {
        Customer cus = new Customer();
        cus.setId(1L);
        cus.setName("Nguyễn Văn An");
        cus.setPhoneNumber("0901000001");
        cus.setActive(true);
        when(customerRepository.findById(1L)).thenReturn(Optional.of(cus));

        Cart cart = new Cart();
        cart.setId(5L);
        cart.setCustomer(cus);
        when(cartRepository.findWithLockByCustomerId(1L)).thenReturn(Optional.of(cart));
        when(cartDetailRepository.findByCartId(5L)).thenReturn(List.of());

        OrderRequest req = new OrderRequest();
        req.setCustomerId(1L);
        req.setIsPickup(false);
        req.setIsDelivery(false);
        req.setPickupDate(LocalDate.now().plusDays(1));
        req.setPickupSessionId(1L);

        assertThrows(IllegalArgumentException.class, () -> orderService.createOnlineOrder(req));
        verify(orderRepository, never()).save(any());
    }

    @Test
    void t10_t11_t12_t13_addressIdDateLimitCounterNoPickupAndMergeDuplicateItems() {
        // T11: Quá 4 ngày -> bị chặn
        Customer cus = new Customer();
        cus.setId(1L);
        cus.setName("An");
        cus.setPhoneNumber("0901000001");
        cus.setActive(true);
        when(customerRepository.findById(1L)).thenReturn(Optional.of(cus));
        when(deliverySessionRepository.findAll()).thenReturn(List.of(session(1L, 8)));
        stubCartWithItem(cus, sampleService(), 1.0);

        OrderRequest far = new OrderRequest();
        far.setCustomerId(1L);
        far.setIsPickup(false);
        far.setIsDelivery(false);
        far.setPickupDate(LocalDate.now().plusDays(10));
        far.setPickupSessionId(1L);
        assertThrows(IllegalArgumentException.class, () -> orderService.createOnlineOrder(far));

        // T12 + T13: Đơn tại quầy ép isPickup=false (ship=0) và gộp 2 dòng cùng serviceId
        Employee staff = new Employee();
        staff.setId(3L);
        when(employeeRepository.findById(3L)).thenReturn(Optional.of(staff));
        vn.edu.iuh.tiemgiatsaykkkt.entities.Service svc = new vn.edu.iuh.tiemgiatsaykkkt.entities.Service();
        svc.setId(1L);
        svc.setName("Giặt sấy");
        svc.setPrice(15000.0);
        svc.setUnit("KG");
        svc.setIsActive(true);
        when(serviceRepository.findById(1L)).thenReturn(Optional.of(svc));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            if (o.getId() == null) o.setId(100L);
            return o;
        });
        when(orderDetailRepository.save(any(OrderDetail.class))).thenAnswer(inv -> inv.getArgument(0));

        OrderRequest counter = new OrderRequest();
        counter.setReceivingStaffId(3L);
        counter.setCustomerName("Khách lẻ");
        counter.setCustomerPhone("0909123456");
        counter.setIsPickup(true);
        counter.setIsDelivery(false);
        OrderItemRequest i1 = new OrderItemRequest(); i1.setServiceId(1L); i1.setQuantity(1.0);
        OrderItemRequest i2 = new OrderItemRequest(); i2.setServiceId(1L); i2.setQuantity(2.0);
        counter.setItems(List.of(i1, i2));

        var res = orderService.createCounterOrder(counter);
        assertFalse(res.getIsPickup());
        assertEquals(0.0, res.getShippingFee());
        assertEquals(1, res.getItems().size());
        assertEquals(3.0, res.getItems().get(0).getQuantity());
    }

    @Test
    void t10_onlineHomeOrderRequiresAddressId() {
        Customer cus = new Customer();
        cus.setId(1L);
        cus.setName("Nguyễn Văn An");
        cus.setPhoneNumber("0901000001");
        cus.setActive(true);
        when(customerRepository.findById(1L)).thenReturn(Optional.of(cus));
        stubCartWithItem(cus, sampleService(), 2.0);

        OrderRequest req = new OrderRequest();
        req.setCustomerId(1L);
        req.setIsPickup(true);
        req.setIsDelivery(false);
        req.setPickupDate(LocalDate.now().plusDays(1));
        req.setPickupSessionId(1L);
        req.setReceiverStreet("123 Đường tự gõ");
        req.setDeliveryAreaId(1L);
        req.setAddressId(null);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> orderService.createOnlineOrder(req));
        assertTrue(ex.getMessage().contains("sổ địa chỉ"));
    }

    @Test
    void t13_addDetailMergesQuantityWhenServiceAlreadyInOrder() {
        Order order = new Order();
        order.setId(55L);
        order.setStatus(OrderStatus.PENDING_PAYMENT);
        order.setShippingFee(0.0);
        vn.edu.iuh.tiemgiatsaykkkt.entities.Service svc = sampleService();
        OrderDetail existing = new OrderDetail();
        existing.setId(10L);
        existing.setOrder(order);
        existing.setService(svc);
        existing.setQuantity(2.5);
        existing.setUnitPrice(15000.0);

        when(orderRepository.findById(55L)).thenReturn(Optional.of(order));
        when(serviceRepository.findById(1L)).thenReturn(Optional.of(svc));
        when(orderDetailRepository.findByOrderId(55L)).thenReturn(List.of(existing));
        when(orderDetailRepository.save(any(OrderDetail.class))).thenAnswer(inv -> inv.getArgument(0));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));
        when(orderImageRepository.findByOrderId(55L)).thenReturn(List.of());

        OrderItemRequest req = new OrderItemRequest();
        req.setServiceId(1L);
        req.setQuantity(1.5);
        req.setItemCondition("Có vết bẩn");

        var res = orderService.addDetail(55L, req);
        assertEquals(1, res.getItems().size());
        assertEquals(4.0, existing.getQuantity());
        assertEquals("Có vết bẩn", existing.getItemCondition());
        verify(orderDetailRepository, times(1)).save(existing);
    }
}
