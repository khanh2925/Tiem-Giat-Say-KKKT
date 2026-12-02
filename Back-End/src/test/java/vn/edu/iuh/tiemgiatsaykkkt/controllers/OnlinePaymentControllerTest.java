package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.OrderResponse;
import vn.edu.iuh.tiemgiatsaykkkt.security.CurrentUser;
import vn.edu.iuh.tiemgiatsaykkkt.services.OrderService;
import vn.edu.iuh.tiemgiatsaykkkt.services.PayOSService;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OnlinePaymentControllerTest {

    @Mock private PayOSService payOSService;
    @Mock private OrderService orderService;
    @Mock private CurrentUser me;

    @InjectMocks
    private OnlinePaymentController controller;

    @Test
    void t32_customerCannotSpoofAtCounterTrue() {
        OrderResponse order = new OrderResponse();
        order.setId(5L);
        order.setCustomerId(1L);
        when(orderService.findById(5L)).thenReturn(order);
        when(me.isStaff()).thenReturn(false);
        when(payOSService.createPaymentUrl(5L, "/don-cua-toi", false)).thenReturn("https://pay.payos.vn/web/full");

        var body = new OnlinePaymentController.CreatePaymentRequest(5L, "/don-cua-toi", "PAYOS", true);
        var res = controller.createPayOS(body);

        assertEquals("https://pay.payos.vn/web/full", res.getBody().get("paymentUrl"));
        verify(payOSService).createPaymentUrl(5L, "/don-cua-toi", false);
        verify(payOSService, never()).createPaymentUrl(5L, "/don-cua-toi", true);
    }

    @Test
    void t32_staffCanUseAtCounterTrue() {
        OrderResponse order = new OrderResponse();
        order.setId(5L);
        order.setCustomerId(1L);
        when(orderService.findById(5L)).thenReturn(order);
        when(me.isStaff()).thenReturn(true);
        when(payOSService.createPaymentUrl(5L, "/employee/don-hang/5", true)).thenReturn("https://pay.payos.vn/web/counter");

        var body = new OnlinePaymentController.CreatePaymentRequest(5L, "/employee/don-hang/5", "PAYOS", true);
        var res = controller.createPayOS(body);

        assertEquals("https://pay.payos.vn/web/counter", res.getBody().get("paymentUrl"));
        verify(payOSService).createPaymentUrl(5L, "/employee/don-hang/5", true);
    }
}
