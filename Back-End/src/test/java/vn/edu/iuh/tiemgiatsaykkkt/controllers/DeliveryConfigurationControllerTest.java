package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import com.fasterxml.jackson.databind.SerializationFeature;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.http.converter.json.Jackson2ObjectMapperBuilder;
import org.springframework.http.converter.json.MappingJackson2HttpMessageConverter;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliveryArea;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliverySession;
import vn.edu.iuh.tiemgiatsaykkkt.exceptions.GlobalExceptionHandler;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.DeliveryAreaRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.DeliverySessionRepository;
import vn.edu.iuh.tiemgiatsaykkkt.services.DeliveryAreaService;
import vn.edu.iuh.tiemgiatsaykkkt.services.DeliverySessionService;

import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class DeliveryConfigurationControllerTest {
    private final DeliveryAreaRepository areas = mock(DeliveryAreaRepository.class);
    private final DeliverySessionRepository sessions = mock(DeliverySessionRepository.class);
    private final MockMvc mvc = MockMvcBuilders.standaloneSetup(
                    new DeliveryAreaController(new DeliveryAreaService(areas)),
                    new DeliverySessionController(new DeliverySessionService(sessions)))
            .setControllerAdvice(new GlobalExceptionHandler())
            .setMessageConverters(new MappingJackson2HttpMessageConverter(Jackson2ObjectMapperBuilder.json()
                    .featuresToDisable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS).build()))
            .build();

    @Test
    void activeAreaListKeepsFieldsUsedByBooking() throws Exception {
        DeliveryArea area = new DeliveryArea();
        area.setId(1L);
        area.setName("Phường 1");
        area.setFeePerTurn(15000);
        area.setIsActive(true);
        when(areas.findByIsActiveTrue()).thenReturn(List.of(area));

        mvc.perform(get("/api/delivery-areas").param("activeOnly", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1))
                .andExpect(jsonPath("$[0].name").value("Phường 1"))
                .andExpect(jsonPath("$[0].feePerTurn").value(15000))
                .andExpect(jsonPath("$[0].isActive").value(true));
    }

    @Test
    void creatingAreaUsesGeneratedIdAndDefaultsActiveTrue() throws Exception {
        when(areas.save(any(DeliveryArea.class))).thenAnswer(invocation -> {
            DeliveryArea area = invocation.getArgument(0);
            assertNull(area.getId());
            area.setId(7L);
            return area;
        });

        mvc.perform(post("/api/delivery-areas").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"id":99,"name":"  Phường 7  ","feePerTurn":12000}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(7))
                .andExpect(jsonPath("$.name").value("Phường 7"))
                .andExpect(jsonPath("$.feePerTurn").value(12000))
                .andExpect(jsonPath("$.isActive").value(true));
    }

    @Test
    void creatingAreaRejectsMissingFractionalOrExcessiveFee() throws Exception {
        mvc.perform(post("/api/delivery-areas").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Phường 8"}
                                """))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/api/delivery-areas").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Phường 8","feePerTurn":0.5}
                                """))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/api/delivery-areas").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Phường 8","feePerTurn":250000}
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void updatingOnlyStartTimeKeepsNameAndEndTime() throws Exception {
        DeliverySession session = new DeliverySession();
        session.setId(2L);
        session.setName("Ca sáng");
        session.setStartTime(LocalTime.of(8, 0));
        session.setEndTime(LocalTime.of(11, 30));
        session.setIsActive(true);
        when(sessions.findById(2L)).thenReturn(Optional.of(session));
        when(sessions.save(session)).thenReturn(session);

        mvc.perform(put("/api/delivery-sessions/2").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"startTime":"09:00:00","isActive":true}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(2))
                .andExpect(jsonPath("$.name").value("Ca sáng"))
                .andExpect(jsonPath("$.startTime").value("09:00:00"))
                .andExpect(jsonPath("$.endTime").value("11:30:00"))
                .andExpect(jsonPath("$.isActive").value(true));
    }

    @Test
    void updatingSessionRejectsEqualTimesAndOverlap() throws Exception {
        DeliverySession morning = new DeliverySession();
        morning.setId(1L);
        morning.setName("Sáng");
        morning.setStartTime(LocalTime.of(8, 0));
        morning.setEndTime(LocalTime.of(11, 0));
        morning.setIsActive(true);

        DeliverySession afternoon = new DeliverySession();
        afternoon.setId(2L);
        afternoon.setName("Chiều");
        afternoon.setStartTime(LocalTime.of(14, 0));
        afternoon.setEndTime(LocalTime.of(17, 0));
        afternoon.setIsActive(true);

        when(sessions.findById(2L)).thenReturn(Optional.of(afternoon));
        when(sessions.findAll()).thenReturn(List.of(morning, afternoon));

        mvc.perform(put("/api/delivery-sessions/2").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"startTime":"14:00:00","endTime":"14:00:00"}
                                """))
                .andExpect(status().isBadRequest());

        mvc.perform(put("/api/delivery-sessions/2").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"startTime":"10:30:00","endTime":"14:00:00"}
                                """))
                .andExpect(status().isBadRequest());
    }
}
