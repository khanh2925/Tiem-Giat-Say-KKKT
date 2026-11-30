package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringBootConfiguration;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.context.ContextConfiguration;
import vn.edu.iuh.tiemgiatsaykkkt.exceptions.GlobalExceptionHandler;
import vn.edu.iuh.tiemgiatsaykkkt.security.SecurityConfig;
import vn.edu.iuh.tiemgiatsaykkkt.services.AccountService;
import vn.edu.iuh.tiemgiatsaykkkt.services.EmployeeService;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest({AuthController.class, EmployeeController.class})
@Import({AuthController.class, EmployeeController.class, GlobalExceptionHandler.class, SecurityConfig.class})
@ContextConfiguration(classes = AccountControllerWebMvcTest.TestApplication.class)
class AccountControllerWebMvcTest {
    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private AccountService accountService;

    @MockBean
    private EmployeeService employeeService;

    @Test
    void registrationValidationReturns400WithMessage() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType("application/json")
                        .content("""
                                {"email":"not-an-email","password":"","phoneNumber":"12","name":""}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    @Test
    void invalidLoginReturns401WithMessage() throws Exception {
        when(accountService.login(any())).thenThrow(new IllegalArgumentException("Sai tài khoản hoặc mật khẩu"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType("application/json")
                        .content("""
                                {"username":"test@example.com","password":"wrong"}
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Sai tài khoản hoặc mật khẩu"));
    }

    @Test
    void employeeListRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/employees"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    @Test
    void customerCannotAccessEmployeeList() throws Exception {
        mockMvc.perform(get("/api/employees").session(sessionFor("CUSTOMER")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    @Test
    void missingEmployeeReturns404WithMessage() throws Exception {
        when(employeeService.findById(404L)).thenReturn(null);

        mockMvc.perform(get("/api/employees/404").session(sessionFor("STAFF")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Không tìm thấy nhân viên id = 404"));
    }

    private MockHttpSession sessionFor(String role) {
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(new UsernamePasswordAuthenticationToken(
                "test-user", null, List.of(new SimpleGrantedAuthority("ROLE_" + role))));
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, context);
        return session;
    }

    @SpringBootConfiguration
    @EnableAutoConfiguration
    static class TestApplication {
    }
}
