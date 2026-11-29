package vn.edu.iuh.tiemgiatsaykkkt.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.AddressRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.CustomerRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.AccountResponse;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.AddressResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Address;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Customer;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliveryArea;
import vn.edu.iuh.tiemgiatsaykkkt.exceptions.ResourceNotFoundException;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.AddressRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.CustomerRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.DeliveryAreaRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.UserRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CustomerService {
    private final CustomerRepository customerRepository;
    private final UserRepository userRepository;
    private final AddressRepository addressRepository;
    private final DeliveryAreaRepository deliveryAreaRepository;
    private final AccountService accountService;

    @Transactional(readOnly = true)
    public List<AccountResponse> findAll(String keyword) {
        List<Customer> customers = keyword == null || keyword.isBlank()
                ? customerRepository.findAll()
                : customerRepository.findByNameContainingIgnoreCaseOrEmailContainingIgnoreCaseOrPhoneNumberContaining(
                        keyword, keyword, keyword);
        return customers.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public AccountResponse findById(Long id) {
        return customerRepository.findById(id).map(this::toResponse).orElse(null);
    }

    @Transactional
    public AccountResponse create(CustomerRequest request) {
        validateNew(request.getEmail(), request.getPassword(), request.getName(), request.getPhoneNumber());
        Customer customer = new Customer();
        copy(request, customer);
        customer.setActive(request.getActive() == null || request.getActive());
        Customer saved = customerRepository.save(customer);
        accountService.linkCounterOrders(saved);   // gắn đơn tại quầy cùng SĐT (R2)
        return toResponse(saved);
    }

    @Transactional
    public AccountResponse update(Long id, CustomerRequest request) {
        Customer customer = customerRepository.findById(id).orElse(null);
        if (customer == null) return null;
        // Kiểm email đúng dạng + chưa dùng, SĐT, họ tên không rỗng, mật khẩu mới >= 6
        if (request.getEmail() != null) {
            String email = AccountService.normalizeEmail(request.getEmail());
            if (!email.equalsIgnoreCase(customer.getEmail()) && userRepository.existsByEmailIgnoreCase(email))
                throw new IllegalArgumentException("Email đã được sử dụng");
        }
        if (request.getPhoneNumber() != null) validatePhoneNumber(request.getPhoneNumber(), id);
        if (request.getName() != null && request.getName().isBlank()) throw new IllegalArgumentException("Họ tên không được để trống");
        if (request.getPassword() != null && !request.getPassword().isBlank()) AccountService.checkPassword(request.getPassword());
        copy(request, customer);
        if (request.getActive() != null) customer.setActive(request.getActive());
        return toResponse(customerRepository.save(customer));
    }

    @Transactional
    public boolean deactivate(Long id) {
        Customer customer = customerRepository.findById(id).orElse(null);
        if (customer == null) return false;
        customer.setActive(false);
        customerRepository.save(customer);
        return true;
    }

    @Transactional(readOnly = true)
    public List<AddressResponse> addresses(Long customerId) {
        ensureCustomer(customerId);
        return addressRepository.findByCustomerId(customerId).stream().map(this::toAddressResponse).toList();
    }

    @Transactional
    public AddressResponse addAddress(Long customerId, AddressRequest request) {
        Customer customer = ensureCustomer(customerId);
        if (request.getAddress() == null || request.getAddress().isBlank())
            throw new IllegalArgumentException("Địa chỉ không được để trống");
        Address address = new Address();
        address.setCustomer(customer);
        address.setAddress(request.getAddress().trim());
        address.setIsDefault(Boolean.TRUE.equals(request.getIsDefault()));
        if (request.getDeliveryAreaId() == null)
            throw new IllegalArgumentException("Phường giao nhận là bắt buộc");
        DeliveryArea area = deliveryAreaRepository.findById(request.getDeliveryAreaId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy khu vực giao nhận"));
        if (!area.getIsActive())
            throw new IllegalArgumentException("Khu vực " + area.getName() + " đang tạm ngưng phục vụ");
        address.setDeliveryArea(area);
        if (address.getIsDefault()) clearDefault(customerId);
        return toAddressResponse(addressRepository.save(address));
    }

    @Transactional
    public boolean deleteAddress(Long customerId, Long addressId) {
        Address address = addressRepository.findByIdAndCustomerId(addressId, customerId).orElse(null);
        if (address == null) return false;
        addressRepository.delete(address);
        // Xoá địa chỉ mặc định thì tự lấy địa chỉ còn lại đầu tiên làm mặc định
        if (Boolean.TRUE.equals(address.getIsDefault()))
            addressRepository.findByCustomerId(customerId).stream().filter(a -> !a.getId().equals(addressId)).findFirst()
                    .ifPresent(a -> { a.setIsDefault(true); addressRepository.save(a); });
        return true;
    }

    // Đặt 1 địa chỉ làm mặc định (các địa chỉ khác bỏ mặc định)
    @Transactional
    public boolean setDefaultAddress(Long customerId, Long addressId) {
        Address address = addressRepository.findByIdAndCustomerId(addressId, customerId).orElse(null);
        if (address == null) return false;
        clearDefault(customerId);
        address.setIsDefault(true);
        addressRepository.save(address);
        return true;
    }

    private Customer ensureCustomer(Long id) {
        return customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy khách hàng id = " + id));
    }

    private void clearDefault(Long customerId) {
        addressRepository.findByCustomerId(customerId).forEach(a -> { a.setIsDefault(false); addressRepository.save(a); });
    }

    private void validateNew(String email, String password, String name, String phoneNumber) {
        if (email == null || email.isBlank() || password == null || password.isBlank() || name == null || name.isBlank())
            throw new IllegalArgumentException("Email, mật khẩu và họ tên là bắt buộc");
        if (userRepository.existsByEmailIgnoreCase(AccountService.normalizeEmail(email))) throw new IllegalArgumentException("Email đã được sử dụng");
        AccountService.checkPassword(password);
        validatePhoneNumber(phoneNumber, null);
    }

    private void copy(CustomerRequest request, Customer customer) {
        if (request.getEmail() != null) customer.setEmail(request.getEmail().trim());
        if (request.getPassword() != null && !request.getPassword().isBlank()) customer.setPassword(request.getPassword());
        if (request.getName() != null) customer.setName(request.getName().trim());
        if (request.getPhoneNumber() != null) customer.setPhoneNumber(AccountService.normalizePhone(request.getPhoneNumber()));
        if (request.getDateOfBirth() != null) customer.setDateOfBirth(request.getDateOfBirth());
    }

    private AccountResponse toResponse(Customer customer) {
        AccountResponse response = accountService.toResponse(customer);
        response.setAccountType("CUSTOMER");
        return response;
    }

    private AddressResponse toAddressResponse(Address address) {
        AddressResponse response = new AddressResponse();
        response.setId(address.getId()); response.setAddress(address.getAddress()); response.setIsDefault(address.getIsDefault());
        if (address.getDeliveryArea() != null) {
            response.setDeliveryAreaId(address.getDeliveryArea().getId());
            response.setDeliveryAreaName(address.getDeliveryArea().getName());
        }
        return response;
    }

    private void validatePhoneNumber(String phoneNumber, Long currentUserId) {
        if (phoneNumber == null || phoneNumber.isBlank())
            throw new IllegalArgumentException("Số điện thoại là bắt buộc");
        String normalized = AccountService.normalizePhone(phoneNumber);   // bỏ khoảng trắng/dấu chấm, kiểm 10 số
        boolean alreadyUsed = currentUserId == null
                ? userRepository.existsByPhoneNumber(normalized)
                : userRepository.existsByPhoneNumberAndIdNot(normalized, currentUserId);
        if (alreadyUsed) throw new IllegalArgumentException("Số điện thoại đã được sử dụng");
    }
}
