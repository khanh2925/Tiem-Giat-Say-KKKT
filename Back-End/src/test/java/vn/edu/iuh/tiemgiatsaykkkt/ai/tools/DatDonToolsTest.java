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
import vn.edu.iuh.tiemgiatsaykkkt.ai.chat.DonNhap;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Address;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliveryArea;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliverySession;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Service;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.AddressRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.DeliverySessionRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.ServiceRepository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

// Bot chỉ soạn đơn nháp; dữ liệu sai thì không có nháp nào
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class DatDonToolsTest {
    @Mock private ServiceRepository serviceRepository;
    @Mock private DeliverySessionRepository sessionRepository;
    @Mock private AddressRepository addressRepository;
    @InjectMocks private DatDonTools tools;

    private final String mai = LocalDate.now().plusDays(1).toString();
    private final String homQua = LocalDate.now().minusDays(1).toString();
    private AtomicReference<DonNhap> hop;

    @BeforeEach
    void duLieu() {
        Service giatSay = new Service();
        giatSay.setId(1L); giatSay.setName("Giặt sấy"); giatSay.setPrice(20000); giatSay.setUnit("KG"); giatSay.setIsActive(true);
        when(serviceRepository.findAll()).thenReturn(List.of(giatSay));

        DeliverySession sang = new DeliverySession();
        sang.setId(5L); sang.setName("Sáng"); sang.setStartTime(LocalTime.of(8, 0)); sang.setEndTime(LocalTime.of(11, 0)); sang.setIsActive(true);
        when(sessionRepository.findAll()).thenReturn(List.of(sang));

        DeliveryArea p3 = new DeliveryArea();
        p3.setId(3L); p3.setName("Phường 3"); p3.setFeePerTurn(15000); p3.setIsActive(true);
        Address nha = new Address();
        nha.setAddress("12 Lê Lợi"); nha.setDeliveryArea(p3); nha.setIsDefault(true);
        when(addressRepository.findByCustomerId(1L)).thenReturn(List.of(nha));
        when(addressRepository.findByCustomerId(2L)).thenReturn(List.of());
    }

    private ToolContext khach(long customerId) {
        hop = new AtomicReference<>();
        return new ToolContext(Map.of("customerId", customerId, "donNhap", hop));
    }

    @Test
    void layTanNhaCoDonNhapDungTien() {
        String tra = tools.nhapDon("giat say", 5, mai, "sáng", true, khach(1L));
        DonNhap don = hop.get();
        assertNotNull(don, tra);
        assertEquals(5 * 20000 + 15000, don.tamTinh());           // 5 kg + 1 lượt ship
        assertEquals("Giặt sấy × 5 kg", don.dichVu());
        assertEquals(1L, don.request().getCustomerId());
        assertTrue(don.request().getIsPickup());
        assertEquals(3L, don.request().getDeliveryAreaId());
        assertTrue(tra.contains("CHƯA được đặt"));
    }

    @Test
    void tuMangToiKhongTinhPhiShip() {
        tools.nhapDon("Giặt sấy", 3, mai, "Sáng", false, khach(2L));
        assertEquals(60000, hop.get().tamTinh());
        assertNull(hop.get().request().getDeliveryAreaId());
    }

    @Test
    void chuaDangNhapKhongCoNhap() {
        assertTrue(tools.nhapDon("Giặt sấy", 5, mai, "Sáng", false, khach(0L)).contains("chưa đăng nhập"));
        assertNull(hop.get());
    }

    @Test
    void dichVuKhongCoKhongCoNhap() {
        assertTrue(tools.nhapDon("Sửa xe", 1, mai, "Sáng", false, khach(1L)).contains("Giặt sấy"));   // gợi ý dịch vụ đang có
        assertNull(hop.get());
    }

    @Test
    void buoiDaQuaKhongCoNhap() {
        assertTrue(tools.nhapDon("Giặt sấy", 5, homQua, "Sáng", false, khach(1L)).contains("đã qua"));
        assertNull(hop.get());
    }

    @Test
    void layTanNhaMaChuaCoDiaChiKhongCoNhap() {
        assertTrue(tools.nhapDon("Giặt sấy", 5, mai, "Sáng", true, khach(2L)).contains("chưa lưu địa chỉ"));
        assertNull(hop.get());
    }
}
