package vn.edu.iuh.tiemgiatsaykkkt.ai.tools;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.ai.chat.model.ToolContext;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.OrderResponse;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.services.OrderService;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

// Tra đơn qua chatbot chỉ được trả đơn của đúng chủ đơn
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class OrderToolsTest {
    @Mock private OrderService orderService;
    @InjectMocks private OrderTools orderTools;

    private static final String KHONG_THAY = "Không tìm thấy đơn số 60";

    @BeforeEach
    void donSo60CuaKhachSo1() {
        OrderResponse order = new OrderResponse();
        order.setId(60L);
        order.setCustomerId(1L);
        order.setCustomerPhone("0901000001");
        order.setStatus(OrderStatus.COMPLETED);
        when(orderService.findById(60L)).thenReturn(order);
    }

    private ToolContext khach(long customerId) {
        return new ToolContext(Map.of("customerId", customerId));
    }

    @Test
    void chuDonDangNhapThayDon() {
        assertTrue(orderTools.traCuuDon(60L, null, khach(1L)).startsWith("Đơn số 60"));
    }

    @Test
    void chuaDangNhapKhongThayDon() {
        assertTrue(orderTools.traCuuDon(60L, null, khach(0L)).startsWith(KHONG_THAY));
    }

    @Test
    void khachKhacDangNhapKhongThayDon() {
        assertTrue(orderTools.traCuuDon(60L, null, khach(2L)).startsWith(KHONG_THAY));
    }

    @Test
    void chuaDangNhapNhungDungSoDienThoaiThayDon() {
        assertTrue(orderTools.traCuuDon(60L, "0901 000 001", khach(0L)).startsWith("Đơn số 60"));
    }

    @Test
    void saiSoDienThoaiKhongThayDon() {
        assertTrue(orderTools.traCuuDon(60L, "0901000002", khach(0L)).startsWith(KHONG_THAY));
    }

    @Test
    void chuDonThayTienConTraBangSoDienThoaiThiKhong() {
        assertTrue(orderTools.traCuuDon(60L, null, khach(1L)).contains("tổng tiền"));
        assertFalse(orderTools.traCuuDon(60L, "0901000001", khach(0L)).contains("tổng tiền"));
    }

    @Test
    void donKhongCoVaDonNguoiKhacTraCungMotCau() {
        String khongCo = orderTools.traCuuDon(99L, null, khach(2L)).replace("99", "60");
        assertEquals(orderTools.traCuuDon(60L, null, khach(2L)), khongCo);
    }
}
