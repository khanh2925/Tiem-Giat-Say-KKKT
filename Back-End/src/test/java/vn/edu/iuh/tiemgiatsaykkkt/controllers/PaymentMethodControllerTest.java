package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import vn.edu.iuh.tiemgiatsaykkkt.entities.PaymentMethod;
import vn.edu.iuh.tiemgiatsaykkkt.exceptions.GlobalExceptionHandler;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PaymentMethodRepository;
import vn.edu.iuh.tiemgiatsaykkkt.services.PaymentMethodService;

import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class PaymentMethodControllerTest {

    private final PaymentMethodRepository repo = mock(PaymentMethodRepository.class);
    private final MockMvc mvc = MockMvcBuilders.standaloneSetup(
                    new PaymentMethodController(new PaymentMethodService(repo)))
            .setControllerAdvice(new GlobalExceptionHandler())
            .build();

    @Test
    void updatePreservesOmittedIsActiveAndDescription() throws Exception {
        PaymentMethod existing = new PaymentMethod();
        existing.setId(2L);
        existing.setName("PayOS");
        existing.setDescription("Quét mã VietQR");
        existing.setIsActive(false);

        when(repo.findById(2L)).thenReturn(Optional.of(existing));
        when(repo.findAll()).thenReturn(List.of(existing));
        when(repo.save(any(PaymentMethod.class))).thenAnswer(i -> i.getArgument(0));

        mvc.perform(put("/api/payment-methods/2")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"PayOS mới"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("PayOS mới"))
                .andExpect(jsonPath("$.description").value("Quét mã VietQR"))
                .andExpect(jsonPath("$.isActive").value(false));
    }
}
