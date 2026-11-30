package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import vn.edu.iuh.tiemgiatsaykkkt.exceptions.GlobalExceptionHandler;
import vn.edu.iuh.tiemgiatsaykkkt.exceptions.ResourceNotFoundException;
import vn.edu.iuh.tiemgiatsaykkkt.services.CustomerService;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CustomerControllerTest {
    @Test
    void addressesReturns404WhenCustomerDoesNotExist() throws Exception {
        CustomerService service = mock(CustomerService.class);
        when(service.addresses(999L))
                .thenThrow(new ResourceNotFoundException("Không tìm thấy khách hàng id = 999"));
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new CustomerController(service, mock(vn.edu.iuh.tiemgiatsaykkkt.security.CurrentUser.class)))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        mockMvc.perform(get("/api/customers/999/addresses"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Không tìm thấy khách hàng id = 999"));
    }
}
