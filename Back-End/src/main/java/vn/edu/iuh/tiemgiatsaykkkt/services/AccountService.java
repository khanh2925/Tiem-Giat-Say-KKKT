package vn.edu.iuh.tiemgiatsaykkkt.services;

import lombok.RequiredArgsConstructor;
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
import vn.edu.iuh.tiemgiatsaykkkt.security.Passwords;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class AccountService {
    private final UserRepository userRepository;
    private final CustomerRepository customerRepository;

    @Transactional
    public AccountResponse register(RegisterRequest request) {
        // Kiểm dữ liệu: họ tên, email đúng dạng + chưa dùng, mật khẩu >= 6, SĐT VN chưa dùng
        require(request.getName(), "Họ tên");
        String email = normalizeEmail(request.getEmail());
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new IllegalArgumentException("Email đã được sử dụng");
        }
        checkPassword(request.getPassword());
        String phoneNumber = validatePhoneNumber(request.getPhoneNumber(), null);
        Customer user = new Customer();
        user.setEmail(email);
        user.setPassword(request.getPassword());
        user.setName(request.getName().trim());
        user.setPhoneNumber(phoneNumber);
        validateDateOfBirth(request.getDateOfBirth());
        user.setDateOfBirth(request.getDateOfBirth());
        user.setActive(true);
        // Không tự gắn đơn vãng lai cùng SĐT: ai cũng đăng ký được bằng SĐT người khác (chưa có OTP)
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
        return updateProfile(id, request, true);
    }

    // requireOld = true khi người dùng tự đổi mật khẩu của mình: phải nhập đúng mật khẩu hiện tại
    // (quản lý đặt lại mật khẩu cho tài khoản khác thì không cần)
    @Transactional
    public AccountResponse updateProfile(Long id, ProfileUpdateRequest request, boolean requireOld) {
        User user = userRepository.findById(id).orElse(null);
        if (user == null) return null;
        // Đổi mật khẩu: mật khẩu hiện tại phải khớp; mật khẩu mới >= 6 ký tự và không toàn khoảng trắng
        if (request.getPassword() != null && !request.getPassword().isEmpty()) {
            if (requireOld && (request.getOldPassword() == null || request.getOldPassword().isBlank())) {
                throw new IllegalArgumentException("Nhập mật khẩu hiện tại để đổi mật khẩu");
            }
            if (request.getOldPassword() != null && !Passwords.matches(request.getOldPassword(), user.getPassword())) {
                throw new IllegalArgumentException("Mật khẩu cũ không đúng");
            }
            checkPassword(request.getPassword());
            if (Passwords.matches(request.getPassword(), user.getPassword())) {
                throw new IllegalArgumentException("Mật khẩu mới phải khác mật khẩu hiện tại");
            }
            user.setPassword(request.getPassword());
        }
        if (request.getName() != null) {
            if (request.getName().isBlank()) {
                throw new IllegalArgumentException("Họ tên không được để trống");
            }
            user.setName(request.getName().trim());
        }
        if (request.getPhoneNumber() != null) {
            user.setPhoneNumber(validatePhoneNumber(request.getPhoneNumber(), id));
        }
        if (request.getDateOfBirth() != null) {
            validateDateOfBirth(request.getDateOfBirth());
            user.setDateOfBirth(request.getDateOfBirth());
        }
        return toResponse(userRepository.save(user));
    }

    // T15: Ngày sinh không ở tương lai, năm >= 1900, tuổi >= 10
    static void validateDateOfBirth(LocalDate dob) {
        if (dob == null) return;
        if (dob.isBefore(LocalDate.of(1900, 1, 1)) || dob.isAfter(LocalDate.now())) {
            throw new IllegalArgumentException("Ngày sinh không hợp lệ");
        }
        if (dob.isAfter(LocalDate.now().minusYears(10))) {
            throw new IllegalArgumentException("Tuổi phải từ 10 trở lên");
        }
    }

    // Đăng nhập bằng email hoặc số điện thoại; mật khẩu so với mã BCrypt đã lưu
    @Transactional(readOnly = true)
    public AccountResponse login(LoginRequest request) {
        require(request.getUsername(), "Email hoặc số điện thoại");
        require(request.getPassword(), "Mật khẩu");
        String u = request.getUsername().trim();
        User user = u.contains("@")
                ? userRepository.findByEmailIgnoreCase(u).orElse(null)
                : userRepository.findFirstByPhoneNumber(u.replaceAll(PHONE_SEPARATORS, "")).orElse(null);
        if (user == null || !Passwords.matches(request.getPassword(), user.getPassword())) {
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

    // Vai trò hiện tại của tài khoản (ADMIN/STAFF/SHIPPER/CUSTOMER); null nếu không còn hoặc đã bị khoá.
    // Bộ lọc ActiveAccountFilter so với vai trò lưu trong phiên để khoá / đổi quyền có hiệu lực ngay
    @Transactional(readOnly = true)
    public String currentRole(Long id) {
        User user = userRepository.findById(id).orElse(null);
        if (user == null || Boolean.FALSE.equals(user.getActive())) return null;
        if (user instanceof Employee e) return e.getRole() != null ? e.getRole().getName() : null;
        return user instanceof Customer ? "CUSTOMER" : null;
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

    // Ký tự ngăn cách hay gõ trong SĐT: khoảng trắng, dấu chấm, gạch ngang
    private static final String PHONE_SEPARATORS = "[\\s.\\-]";

    // Chuẩn hoá SĐT (bỏ ngăn cách) rồi kiểm đúng dạng VN: 10 số, bắt đầu bằng 0
    public static String normalizePhone(String phoneNumber) {
        if (phoneNumber == null || phoneNumber.isBlank())
            throw new IllegalArgumentException("Số điện thoại không được để trống");
        String p = phoneNumber.replaceAll(PHONE_SEPARATORS, "");
        if (!p.matches("0\\d{9}"))
            throw new IllegalArgumentException("Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0");
        return p;
    }

    // Email bắt buộc, đúng dạng ten@mien.xx (chuẩn hoá chữ thường để khớp ràng buộc UNIQUE ở DB)
    public static String normalizeEmail(String email) {
        if (email == null || email.isBlank()) throw new IllegalArgumentException("Email không được để trống");
        String e = email.trim().toLowerCase(Locale.ROOT);
        if (!e.matches("[^@\\s]+@[^@\\s]+\\.[^@\\s]+")) throw new IllegalArgumentException("Email không đúng định dạng");
        return e;
    }

    // Mật khẩu tối thiểu 6 ký tự và không được chứa bất kỳ khoảng trắng nào
    public static void checkPassword(String password) {
        if (password == null || password.isBlank() || password.length() < 6) {
            throw new IllegalArgumentException("Mật khẩu phải có ít nhất 6 ký tự");
        }
        if (password.chars().anyMatch(Character::isWhitespace)) {
            throw new IllegalArgumentException("Mật khẩu không được chứa khoảng trắng");
        }
    }

    private String validatePhoneNumber(String phoneNumber, Long currentUserId) {
        String normalized = normalizePhone(phoneNumber);
        boolean alreadyUsed = currentUserId == null
                ? userRepository.existsByPhoneNumber(normalized)
                : userRepository.existsByPhoneNumberAndIdNot(normalized, currentUserId);
        if (alreadyUsed) throw new IllegalArgumentException("Số điện thoại đã được sử dụng");
        return normalized;
    }
}
