package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.RegisterRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.ProfileUpdateRequest;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Customer;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.CustomerRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.UserRepository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;
import static org.mockito.ArgumentMatchers.any;

import java.util.List;
import java.util.Optional;

@ExtendWith(MockitoExtension.class)
class AccountServiceTest {
    @Mock private UserRepository userRepository;
    @Mock private CustomerRepository customerRepository;
    @InjectMocks private AccountService accountService;

    @Test
    void registerRequiresPhoneNumber() {
        RegisterRequest request = validRequest();
        request.setPhoneNumber(" ");

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class, () -> accountService.register(request));

        assertEquals("Số điện thoại không được để trống", exception.getMessage());
    }

    @Test
    void registerRejectsDuplicatePhoneNumber() {
        RegisterRequest request = validRequest();
        when(userRepository.existsByPhoneNumber("0909000000")).thenReturn(true);

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class, () -> accountService.register(request));

        assertEquals("Số điện thoại đã được sử dụng", exception.getMessage());
    }

    @Test
    void registerRequiresPhoneWhenFieldIsOmitted() {
        RegisterRequest request = validRequest();
        request.setPhoneNumber(null);
        assertThrows(IllegalArgumentException.class, () -> accountService.register(request));
    }

    @Test
    void registerTrimsPhoneNumberBeforeSaving() {
        RegisterRequest request = validRequest();
        request.setPhoneNumber(" 0909000000 ");
        when(customerRepository.save(any(Customer.class))).thenAnswer(call -> call.getArgument(0));
        assertEquals("0909000000", accountService.register(request).getPhoneNumber());
    }

    @Test
    void profileMayKeepItsOwnPhoneNumber() {
        Customer customer = new Customer();
        customer.setId(1L);
        customer.setPhoneNumber("0909000000");
        when(userRepository.findById(1L)).thenReturn(Optional.of(customer));
        when(userRepository.save(customer)).thenReturn(customer);
        ProfileUpdateRequest request = new ProfileUpdateRequest();
        request.setPhoneNumber("0909000000");
        assertEquals("0909000000", accountService.updateProfile(1L, request).getPhoneNumber());
    }

    @Test
    void profileRejectsAnotherUsersPhoneNumber() {
        Customer customer = new Customer();
        customer.setId(1L);
        when(userRepository.findById(1L)).thenReturn(Optional.of(customer));
        when(userRepository.existsByPhoneNumberAndIdNot("0909000000", 1L)).thenReturn(true);
        ProfileUpdateRequest request = new ProfileUpdateRequest();
        request.setPhoneNumber("0909000000");
        assertThrows(IllegalArgumentException.class, () -> accountService.updateProfile(1L, request));
    }

    @Test
    void registerRejectsBadEmailPhoneAndShortPassword() {
        RegisterRequest badEmail = validRequest();
        badEmail.setEmail("khongphaiemail");
        assertThrows(IllegalArgumentException.class, () -> accountService.register(badEmail));
        RegisterRequest badPhone = validRequest();
        badPhone.setPhoneNumber("abc");
        assertThrows(IllegalArgumentException.class, () -> accountService.register(badPhone));
        RegisterRequest shortPassword = validRequest();
        shortPassword.setPassword("1");
        assertThrows(IllegalArgumentException.class, () -> accountService.register(shortPassword));
    }

    @Test
    void registerNormalizesSpacedPhoneBeforeDuplicateCheck() {
        RegisterRequest request = validRequest();
        request.setPhoneNumber("0909 000.000");
        when(userRepository.existsByPhoneNumber("0909000000")).thenReturn(true);
        assertThrows(IllegalArgumentException.class, () -> accountService.register(request));
    }

    @Test
    void registerDoesNotTouchWalkInOrders() {
        when(customerRepository.save(any(Customer.class))).thenAnswer(call -> call.getArgument(0));
        assertNotNull(accountService.register(validRequest()));   // đơn vãng lai cùng SĐT không bị gắn (không còn OrderRepository)
    }

    @Test
    void changePasswordChecksOldPasswordWhenSent() {
        Customer customer = new Customer();
        customer.setId(1L);
        customer.setPassword("123456");
        when(userRepository.findById(1L)).thenReturn(Optional.of(customer));
        ProfileUpdateRequest wrongOld = new ProfileUpdateRequest();
        wrongOld.setOldPassword("sai");
        wrongOld.setPassword("654321");
        assertThrows(IllegalArgumentException.class, () -> accountService.updateProfile(1L, wrongOld));
        ProfileUpdateRequest tooShort = new ProfileUpdateRequest();
        tooShort.setPassword("1");
        assertThrows(IllegalArgumentException.class, () -> accountService.updateProfile(1L, tooShort));
    }

    // Tự đổi mật khẩu mà không nhập mật khẩu hiện tại thì bị chặn; quản lý đặt lại cho người khác thì được
    @Test
    void selfChangeNeedsCurrentPasswordButAdminResetDoesNot() {
        Customer customer = new Customer();
        customer.setId(1L);
        customer.setPassword("123456");
        when(userRepository.findById(1L)).thenReturn(Optional.of(customer));
        when(userRepository.save(any())).thenAnswer(i -> i.getArgument(0));
        ProfileUpdateRequest noOld = new ProfileUpdateRequest();
        noOld.setPassword("654321");
        IllegalArgumentException e = assertThrows(IllegalArgumentException.class, () -> accountService.updateProfile(1L, noOld, true));
        assertEquals("Nhập mật khẩu hiện tại để đổi mật khẩu", e.getMessage());
        assertNotNull(accountService.updateProfile(1L, noOld, false));
    }

    @Test
    void registerNormalizesEmailToLowercase() {
        RegisterRequest request = validRequest();
        request.setEmail("  NewUser@Example.COM ");
        when(customerRepository.save(any(Customer.class))).thenAnswer(call -> call.getArgument(0));
        assertEquals("newuser@example.com", accountService.register(request).getEmail());
    }

    @Test
    void registerAndProfileRejectWhitespaceOnlyPassword() {
        RegisterRequest register = validRequest();
        register.setPassword("      ");
        assertThrows(IllegalArgumentException.class, () -> accountService.register(register));

        Customer customer = new Customer();
        customer.setId(1L);
        customer.setPassword("123456");
        when(userRepository.findById(1L)).thenReturn(Optional.of(customer));
        ProfileUpdateRequest blankPass = new ProfileUpdateRequest();
        blankPass.setOldPassword("123456");
        blankPass.setPassword("      ");
        assertThrows(IllegalArgumentException.class, () -> accountService.updateProfile(1L, blankPass, true));
    }

    @Test
    void checkPasswordRejectsAnyWhitespace() {
        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> AccountService.checkPassword("abc 123"));
        assertEquals("Mật khẩu không được chứa khoảng trắng", ex.getMessage());
        assertThrows(IllegalArgumentException.class, () -> AccountService.checkPassword(" 123456"));
        assertThrows(IllegalArgumentException.class, () -> AccountService.checkPassword("123456 "));
    }

    @Test
    void updateProfileRejectsNewPasswordSameAsCurrent() {
        Customer user = new Customer();
        user.setId(5L);
        user.setPassword("123456");
        when(userRepository.findById(5L)).thenReturn(Optional.of(user));

        ProfileUpdateRequest req = new ProfileUpdateRequest();
        req.setOldPassword("123456");
        req.setPassword("123456");

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> accountService.updateProfile(5L, req));
        assertEquals("Mật khẩu mới phải khác mật khẩu hiện tại", ex.getMessage());
        org.mockito.Mockito.verify(userRepository, org.mockito.Mockito.never()).save(any());
    }

    private RegisterRequest validRequest() {
        RegisterRequest request = new RegisterRequest();
        request.setEmail("new@example.com");
        request.setPassword("123456");
        request.setName("Khách mới");
        request.setPhoneNumber("0909000000");
        return request;
    }
}
