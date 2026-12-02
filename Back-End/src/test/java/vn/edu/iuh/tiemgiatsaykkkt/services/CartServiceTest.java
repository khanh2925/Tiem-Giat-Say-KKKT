package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.CartItemRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.CartResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Cart;
import vn.edu.iuh.tiemgiatsaykkkt.entities.CartDetail;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Customer;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Service;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.CartDetailRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.CartRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.CustomerRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.ServiceRepository;
import vn.edu.iuh.tiemgiatsaykkkt.tracking.UserEventService;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CartServiceTest {
    @Mock private CartRepository cartRepository;
    @Mock private CartDetailRepository detailRepository;
    @Mock private CustomerRepository customerRepository;
    @Mock private ServiceRepository serviceRepository;
    @Mock private UserEventService userEventService;
    @InjectMocks private CartService cartService;

    @Test
    void addItemAcquiresCartLockAndMergesExistingService() {
        Customer customer = new Customer();
        customer.setId(1L);
        Cart cart = new Cart();
        cart.setId(10L);
        cart.setCustomer(customer);

        Service service = new Service();
        service.setId(2L);
        service.setName("Giặt sấy thường");
        service.setUnit("KG");
        service.setPrice(15000);
        service.setIsActive(true);

        CartDetail existing = new CartDetail();
        existing.setId(100L);
        existing.setCart(cart);
        existing.setService(service);
        existing.setQuantity(2.0);

        when(cartRepository.findWithLockByCustomerId(1L)).thenReturn(Optional.of(cart));
        when(serviceRepository.findById(2L)).thenReturn(Optional.of(service));
        when(detailRepository.findByCartIdAndServiceId(10L, 2L)).thenReturn(Optional.of(existing));
        when(detailRepository.save(existing)).thenReturn(existing);
        when(detailRepository.findByCartId(10L)).thenReturn(List.of(existing));

        CartItemRequest req = new CartItemRequest();
        req.setServiceId(2L);
        req.setQuantity(1.5);

        CartResponse response = cartService.addItem(1L, req);

        verify(cartRepository).findWithLockByCustomerId(1L);
        assertEquals(3.5, existing.getQuantity());
        assertEquals(1, response.getItems().size());
        assertEquals(52500.0, response.getTotal());
    }

    @Test
    void addItemRejectsServiceWithNullIsActiveWithoutNpe() {
        Customer customer = new Customer();
        customer.setId(1L);
        Cart cart = new Cart();
        cart.setId(10L);
        cart.setCustomer(customer);

        Service service = new Service();
        service.setId(2L);
        service.setIsActive(null);

        when(cartRepository.findWithLockByCustomerId(1L)).thenReturn(Optional.of(cart));
        when(serviceRepository.findById(2L)).thenReturn(Optional.of(service));

        CartItemRequest req = new CartItemRequest();
        req.setServiceId(2L);
        req.setQuantity(1.0);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> cartService.addItem(1L, req));
        assertEquals("Dịch vụ đang tạm ngưng", ex.getMessage());
    }

    @Test
    void addItemCreatesNewCartDetailWhenAbsent() {
        Customer customer = new Customer();
        customer.setId(1L);
        Cart cart = new Cart();
        cart.setId(10L);
        cart.setCustomer(customer);

        Service service = new Service();
        service.setId(3L);
        service.setName("Giặt vest");
        service.setUnit("ITEM");
        service.setPrice(80000);
        service.setIsActive(true);

        when(cartRepository.findWithLockByCustomerId(1L)).thenReturn(Optional.of(cart));
        when(serviceRepository.findById(3L)).thenReturn(Optional.of(service));
        when(detailRepository.findByCartIdAndServiceId(10L, 3L)).thenReturn(Optional.empty());
        when(detailRepository.save(any(CartDetail.class))).thenAnswer(inv -> inv.getArgument(0));
        when(detailRepository.findByCartId(10L)).thenReturn(List.of());

        CartItemRequest req = new CartItemRequest();
        req.setServiceId(3L);
        req.setQuantity(1.0);

        cartService.addItem(1L, req);

        verify(detailRepository).save(any(CartDetail.class));
    }

    @Test
    void addItemStillSucceedsWhenMongoTrackingFails() {
        Customer customer = new Customer();
        customer.setId(1L);
        Cart cart = new Cart();
        cart.setId(10L);
        cart.setCustomer(customer);

        Service service = new Service();
        service.setId(3L);
        service.setName("Giặt vest");
        service.setUnit("ITEM");
        service.setPrice(80000);
        service.setIsActive(true);

        when(cartRepository.findWithLockByCustomerId(1L)).thenReturn(Optional.of(cart));
        when(serviceRepository.findById(3L)).thenReturn(Optional.of(service));
        when(detailRepository.findByCartIdAndServiceId(10L, 3L)).thenReturn(Optional.empty());
        when(detailRepository.save(any(CartDetail.class))).thenAnswer(inv -> inv.getArgument(0));
        when(detailRepository.findByCartId(10L)).thenReturn(List.of());
        doThrow(new RuntimeException("MongoDB down")).when(userEventService).record(any(), any(), any(), any());

        CartItemRequest req = new CartItemRequest();
        req.setServiceId(3L);
        req.setQuantity(1.0);

        CartResponse response = cartService.addItem(1L, req);

        assertEquals(10L, response.getId());
        verify(detailRepository).save(any(CartDetail.class));
    }

    @Test
    void addItemRejectsFractionalItemAndInvalidKg() {
        Customer customer = new Customer();
        customer.setId(1L);
        Cart cart = new Cart();
        cart.setId(10L);
        cart.setCustomer(customer);

        Service itemService = new Service();
        itemService.setId(3L);
        itemService.setName("Giặt vest");
        itemService.setUnit("ITEM");
        itemService.setIsActive(true);

        Service kgService = new Service();
        kgService.setId(2L);
        kgService.setName("Giặt sấy thường");
        kgService.setUnit("KG");
        kgService.setIsActive(true);

        when(cartRepository.findWithLockByCustomerId(1L)).thenReturn(Optional.of(cart));
        when(serviceRepository.findById(3L)).thenReturn(Optional.of(itemService));
        when(serviceRepository.findById(2L)).thenReturn(Optional.of(kgService));

        CartItemRequest fractionalItem = new CartItemRequest();
        fractionalItem.setServiceId(3L);
        fractionalItem.setQuantity(1.5);
        assertThrows(IllegalArgumentException.class, () -> cartService.addItem(1L, fractionalItem));

        for (double badKg : new double[]{0.05, 101.0, 2.55}) {
            CartItemRequest req = new CartItemRequest();
            req.setServiceId(2L);
            req.setQuantity(badKg);
            assertThrows(IllegalArgumentException.class, () -> cartService.addItem(1L, req));
        }
    }

    @Test
    void addItemAcceptsValidKgAndItem() {
        Customer customer = new Customer();
        customer.setId(1L);
        Cart cart = new Cart();
        cart.setId(10L);
        cart.setCustomer(customer);

        Service kgService = new Service();
        kgService.setId(2L);
        kgService.setName("Giặt sấy thường");
        kgService.setUnit("KG");
        kgService.setPrice(15000);
        kgService.setIsActive(true);

        Service itemService = new Service();
        itemService.setId(3L);
        itemService.setName("Giặt vest");
        itemService.setUnit("ITEM");
        itemService.setPrice(80000);
        itemService.setIsActive(true);

        when(cartRepository.findWithLockByCustomerId(1L)).thenReturn(Optional.of(cart));
        when(serviceRepository.findById(2L)).thenReturn(Optional.of(kgService));
        when(serviceRepository.findById(3L)).thenReturn(Optional.of(itemService));
        when(detailRepository.findByCartIdAndServiceId(10L, 2L)).thenReturn(Optional.empty());
        when(detailRepository.findByCartIdAndServiceId(10L, 3L)).thenReturn(Optional.empty());
        when(detailRepository.save(any(CartDetail.class))).thenAnswer(inv -> inv.getArgument(0));
        when(detailRepository.findByCartId(10L)).thenReturn(List.of());

        CartItemRequest kgReq = new CartItemRequest();
        kgReq.setServiceId(2L);
        kgReq.setQuantity(2.5);
        cartService.addItem(1L, kgReq);

        CartItemRequest itemReq = new CartItemRequest();
        itemReq.setServiceId(3L);
        itemReq.setQuantity(3.0);
        cartService.addItem(1L, itemReq);
    }

    @Test
    void getOrCreateExcludesInactiveServiceFromTotal() {
        Customer customer = new Customer();
        customer.setId(1L);
        Cart cart = new Cart();
        cart.setId(10L);
        cart.setCustomer(customer);

        Service activeSvc = new Service();
        activeSvc.setId(1L);
        activeSvc.setName("Giặt sấy");
        activeSvc.setUnit("KG");
        activeSvc.setPrice(15000);
        activeSvc.setIsActive(true);

        Service inactiveSvc = new Service();
        inactiveSvc.setId(2L);
        inactiveSvc.setName("Giặt hấp");
        inactiveSvc.setUnit("ITEM");
        inactiveSvc.setPrice(80000);
        inactiveSvc.setIsActive(false);

        CartDetail d1 = new CartDetail();
        d1.setId(1L);
        d1.setCart(cart);
        d1.setService(activeSvc);
        d1.setQuantity(2.0);

        CartDetail d2 = new CartDetail();
        d2.setId(2L);
        d2.setCart(cart);
        d2.setService(inactiveSvc);
        d2.setQuantity(1.0);

        when(customerRepository.findById(1L)).thenReturn(Optional.of(customer));
        when(cartRepository.findByCustomerId(1L)).thenReturn(Optional.of(cart));
        when(detailRepository.findByCartId(10L)).thenReturn(List.of(d1, d2));

        CartResponse res = cartService.getOrCreate(1L);
        assertEquals(30000.0, res.getTotal());
        assertEquals(true, res.getItems().get(0).getIsActive());
        assertEquals(false, res.getItems().get(1).getIsActive());
    }
}
