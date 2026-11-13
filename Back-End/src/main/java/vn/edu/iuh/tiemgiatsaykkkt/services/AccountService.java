package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.ProfileUpdateRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.RegisterRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.AccountResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.User;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Customer;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Employee;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.LoginRequest;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.CustomerRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.UserRepository;

import java.util.List;

@Service
public class AccountService {
    private final UserRepository userRepository;
    private final CustomerRepository customerRepository;

    public AccountService(UserRepository userRepository, CustomerRepository customerRepository) {
        this.userRepository = userRepository;
        this.customerRepository = customerRepository;
    }

    @Transactional
    public AccountResponse register(RegisterRequest request) {
        require(request.getEmail(), "Email");
        require(request.getPassword(), "Mật khẩu");
        require(request.getName(), "Họ tên");
        if (userRepository.existsByEmailIgnoreCase(request.getEmail().trim())) {
            throw new IllegalArgumentException("Email đã được sử dụng");
        }
        String phoneNumber = validatePhoneNumber(request.getPhoneNumber(), null);
        Customer user = new Customer();
        user.setEmail(request.getEmail().trim());
        user.setPassword(request.getPassword());
        user.setName(request.getName().trim());
        user.setPhoneNumber(phoneNumber);
        user.setDateOfBirth(request.getDateOfBirth());
        user.setActive(true);
        return toResponse(customerRepository.save(user));
    }

    @Transactional(readOnly = true)
    public AccountResponse findById(Long id) {
        return userRepository.findById(id).map(this::toResponse).orElse(null);
    }

    @Transactional(readOnly = true)
    public List<AccountResponse> findAll() {
        return userRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional
    public AccountResponse updateProfile(Long id, ProfileUpdateRequest request) {
        User user = userRepository.findById(id).orElse(null);
        if (user == null) return null;
        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            user.setPassword(request.getPassword());
        }
        if (request.getName() != null && !request.getName().isBlank()) user.setName(request.getName().trim());
        if (request.getPhoneNumber() != null) {
            user.setPhoneNumber(validatePhoneNumber(request.getPhoneNumber(), id));
        }
        if (request.getDateOfBirth() != null) user.setDateOfBirth(request.getDateOfBirth());
        return toResponse(userRepository.save(user));
    }

    // Đăng nhập bằng email hoặc số điện thoại (bản demo: so mật khẩu dạng chữ thường, chưa mã hoá)
    @Transactional(readOnly = true)
    public AccountResponse login(LoginRequest request) {
        require(request.getUsername(), "Email hoặc số điện thoại");
        require(request.getPassword(), "Mật khẩu");
        String u = request.getUsername().trim();
        User user = u.contains("@")
                ? userRepository.findByEmailIgnoreCase(u).orElse(null)
                : userRepository.findFirstByPhoneNumber(u.replace(" ", "")).orElse(null);
        if (user == null || !request.getPassword().equals(user.getPassword())) {
            throw new IllegalArgumentException("Sai tài khoản hoặc mật khẩu");
        }
        if (Boolean.FALSE.equals(user.getActive())) {
            throw new IllegalArgumentException("Tài khoản đã bị khoá");
        }
        AccountResponse r = toResponse(user);
        if (user instanceof Employee e && e.getRole() != null) {
            r.setRoleId(e.getRole().getId());
            r.setRoleName(e.getRole().getName());
        } else if (user instanceof Customer) {
            r.setRoleName("CUSTOMER");
        }
        return r;
    }

    public AccountResponse toResponse(User user) {
        AccountResponse response = new AccountResponse();
        response.setId(user.getId());
        response.setEmail(user.getEmail());
        response.setPhoneNumber(user.getPhoneNumber());
        response.setName(user.getName());
        response.setDateOfBirth(user.getDateOfBirth());
        response.setActive(user.getActive());
        response.setAccountType(user.getClass().getSimpleName().toUpperCase());
        return response;
    }

    private void require(String value, String field) {
        if (value == null || value.isBlank()) throw new IllegalArgumentException(field + " không được để trống");
    }

    private String validatePhoneNumber(String phoneNumber, Long currentUserId) {
        require(phoneNumber, "Số điện thoại");
        String normalized = phoneNumber.trim();
        boolean alreadyUsed = currentUserId == null
                ? userRepository.existsByPhoneNumber(normalized)
                : userRepository.existsByPhoneNumberAndIdNot(normalized, currentUserId);
        if (alreadyUsed) throw new IllegalArgumentException("Số điện thoại đã được sử dụng");
        return normalized;
    }
}
