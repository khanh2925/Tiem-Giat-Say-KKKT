package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.DeliveryAssignmentResponse;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.PromotionResponse;
import vn.edu.iuh.tiemgiatsaykkkt.exceptions.GlobalExceptionHandler;
import vn.edu.iuh.tiemgiatsaykkkt.security.CurrentUser;
import vn.edu.iuh.tiemgiatsaykkkt.services.DeliveryAssignmentService;
import vn.edu.iuh.tiemgiatsaykkkt.services.PromotionService;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class DeliveryPromotionValidationTest {
    private final DeliveryAssignmentService assignments = mock(DeliveryAssignmentService.class);
    private final PromotionService promotions = mock(PromotionService.class);
    private final CurrentUser currentUser = mock(CurrentUser.class);
    private final MockMvc mvc = MockMvcBuilders.standaloneSetup(
                    new DeliveryAssignmentController(assignments, currentUser),
                    new PromotionController(promotions))
            .setControllerAdvice(new GlobalExceptionHandler())
            .build();

    @Test
    void creatingPromotionWithoutNameOrDatesReturns400() throws Exception {
        mvc.perform(post("/api/promotions").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":" ","discount":10}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("Tên chương trình khuyến mãi")))
                .andExpect(jsonPath("$.message", containsString("Ngày bắt đầu")))
                .andExpect(jsonPath("$.message", containsString("Ngày kết thúc")));
        verifyNoInteractions(promotions);
    }

    @Test
    void updatingPromotionWithInvalidDiscountOrWeightReturns400() throws Exception {
        mvc.perform(put("/api/promotions/1").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Ưu đãi","startDate":"2026-11-30","endDate":"2026-12-01","kg":-1,"discount":101}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("Mức giảm phải từ 1 đến 100%")))
                .andExpect(jsonPath("$.message", containsString("Điều kiện số kg không được âm")));
        verifyNoInteractions(promotions);
    }

    @ParameterizedTest
    @ValueSource(ints = {1, 100})
    void promotionAllowsBoundaryDiscountsWithOptionalFieldsOmitted(int discount) throws Exception {
        when(promotions.create(any())).thenReturn(new PromotionResponse());
        mvc.perform(post("/api/promotions").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Ưu đãi","startDate":"2026-11-30","endDate":"2026-12-01","discount":%d}
                                """.formatted(discount)))
                .andExpect(status().isCreated());
    }

    @Test
    void assignmentRejectsMissingIdsAndUnknownType() throws Exception {
        mvc.perform(post("/api/delivery-assignments").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"orderId":1,"assignmentType":"OTHER"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("Chưa chọn shipper")))
                .andExpect(jsonPath("$.message", containsString("Chưa chọn buổi giao")))
                .andExpect(jsonPath("$.message", containsString("Loại lượt chỉ được là PICKUP")));
        verifyNoInteractions(assignments);
    }

    @Test
    void assignmentAcceptsTypeWithWhitespaceAndLowerCase() throws Exception {
        when(assignments.createAssignment(any())).thenReturn(new DeliveryAssignmentResponse());
        mvc.perform(post("/api/delivery-assignments").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"orderId":1,"deliveryStaffId":2,"deliverySessionId":3,"assignmentType":" pickup "}
                                """))
                .andExpect(status().isCreated());
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            pickup-success | {"bagCount":0} | Số túi đồ phải lớn hơn 0
            pickup-success | {"bagCount":51} | Số túi đồ tối đa 50
            failed | {"reason":"   "} | Lý do không thành công không được để trống
            deliver-success | {"isPaymentConfirmed":1} | dữ liệu JSON không đúng
            deliver-success | {"isPaymentConfirmed":"true"} | dữ liệu JSON không đúng
            deliver-success | {"isPaymentConfirmed": | dữ liệu JSON không đúng
            """)
    void shipperActionsRejectInvalidPayloads(String action, String body, String message) throws Exception {
        mvc.perform(put("/api/delivery-assignments/1/" + action)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString(message)));
        verifyNoInteractions(assignments);
    }

    @ParameterizedTest
    @ValueSource(strings = {"pickup-success", "deliver-success"})
    void shipperActionsStillAcceptAnOmittedBody(String action) throws Exception {
        mvc.perform(put("/api/delivery-assignments/1/" + action))
                .andExpect(status().isOk());
    }

    @ParameterizedTest
    @ValueSource(booleans = {false, true})
    void deliveryPassesBooleanPaymentConfirmationToService(boolean confirmed) throws Exception {
        when(currentUser.shipperId(null)).thenReturn(4L);
        mvc.perform(put("/api/delivery-assignments/1/deliver-success").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"isPaymentConfirmed":%s}
                                """.formatted(confirmed)))
                .andExpect(status().isOk());
        verify(assignments).confirmDeliver(eq(1L), eq(4L),
                argThat(request -> Boolean.valueOf(confirmed).equals(request.getIsPaymentConfirmed())));
    }
}
