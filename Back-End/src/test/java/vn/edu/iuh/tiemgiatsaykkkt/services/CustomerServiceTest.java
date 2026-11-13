package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.AddressRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.CustomerRequest;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Customer;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliveryArea;
import vn.edu.iuh.tiemgiatsaykkkt.exceptions.ResourceNotFoundException;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.AddressRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.CustomerRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.DeliveryAreaRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.UserRepository;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CustomerServiceTest {
    @Mock private CustomerRepository customerRepository;
    @Mock private UserRepository userRepository;
    @Mock private AddressRepository addressRepository;
    @Mock private DeliveryAreaRepository deliveryAreaRepository;
    @Mock private AccountService accountService;
    @InjectMocks private CustomerService customerService;

    @Test
    void createCustomerRequiresPhoneNumber() {
        CustomerRequest request = new CustomerRequest();
        request.setEmail("customer@example.com");
        request.setPassword("123456");
        request.setName("Khách hàng");

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class, () -> customerService.create(request));

        assertEquals("Số điện thoại là bắt buộc", exception.getMessage());
    }

    @Test
    void addressesThrowsNotFoundForUnknownCustomer() {
        when(customerRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> customerService.addresses(999L));
    }

    @Test
    void createCustomerRejectsDuplicatePhoneAcrossAllUsers() {
        CustomerRequest request = new CustomerRequest();
        request.setEmail("customer@example.com");
        request.setPassword("123456");
        request.setName("Khách hàng");
        request.setPhoneNumber(" 0909000000 ");
        when(userRepository.existsByPhoneNumber("0909000000")).thenReturn(true);

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class, () -> customerService.create(request));

        assertEquals("Số điện thoại đã được sử dụng", exception.getMessage());
    }

    @Test
    void addAddressRejectsDeliveryAreaInactiveByDefault() {
        Customer customer = new Customer();
        DeliveryArea area = new DeliveryArea();
        area.setName("Phường chưa kích hoạt");
        when(customerRepository.findById(1L)).thenReturn(Optional.of(customer));
        when(deliveryAreaRepository.findById(3L)).thenReturn(Optional.of(area));
        AddressRequest request = new AddressRequest();
        request.setAddress("1 Lê Lợi");
        request.setDeliveryAreaId(3L);

        assertThrows(IllegalArgumentException.class, () -> customerService.addAddress(1L, request));
    }

    @Test
    void addAddressRequiresDeliveryArea() {
        Customer customer = new Customer();
        customer.setId(1L);
        when(customerRepository.findById(1L)).thenReturn(Optional.of(customer));
        AddressRequest request = new AddressRequest();
        request.setAddress("12 Nguyễn Văn Lượng");

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class, () -> customerService.addAddress(1L, request));

        assertEquals("Phường giao nhận là bắt buộc", exception.getMessage());
    }

    @Test
    void addAddressRejectsInactiveDeliveryArea() {
        Customer customer = new Customer();
        customer.setId(1L);
        DeliveryArea area = new DeliveryArea();
        area.setId(3L);
        area.setName("Quận 1");
        area.setIsActive(false);
        when(customerRepository.findById(1L)).thenReturn(Optional.of(customer));
        when(deliveryAreaRepository.findById(3L)).thenReturn(Optional.of(area));
        AddressRequest request = new AddressRequest();
        request.setAddress("1 Lê Lợi");
        request.setDeliveryAreaId(3L);

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class, () -> customerService.addAddress(1L, request));

        assertEquals("Khu vực Quận 1 đang tạm ngưng phục vụ", exception.getMessage());
    }
}
