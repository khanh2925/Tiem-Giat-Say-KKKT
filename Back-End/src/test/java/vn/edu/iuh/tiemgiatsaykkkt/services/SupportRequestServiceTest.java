package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.SupportRequestRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.SupportRespondRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.SupportRequestResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Customer;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Employee;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.entities.SupportRequest;
import vn.edu.iuh.tiemgiatsaykkkt.enums.SupportStatus;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.CustomerRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.EmployeeRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.OrderRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.SupportRequestRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SupportRequestServiceTest {

    @Mock
    private SupportRequestRepository supportRequestRepository;

    @Mock
    private CustomerRepository customerRepository;

    @Mock
    private EmployeeRepository employeeRepository;

    @Mock
    private OrderRepository orderRepository;

    @InjectMocks
    private SupportRequestService supportRequestService;

    @Test
    void findAll_statusRongTraHet() {
        SupportRequest sr1 = buildSupportRequest(1L, "Giao trễ", SupportStatus.PENDING);
        SupportRequest sr2 = buildSupportRequest(2L, "Đổi địa chỉ", SupportStatus.RESOLVED);

        when(supportRequestRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(sr1, sr2));

        List<SupportRequestResponse> resultNull = supportRequestService.findAll(null);
        List<SupportRequestResponse> resultBlank = supportRequestService.findAll("   ");

        assertEquals(2, resultNull.size());
        assertEquals(2, resultBlank.size());
        verify(supportRequestRepository, times(2)).findAllByOrderByCreatedAtDesc();
    }

    @Test
    void findAll_locDungTheoTrangThai() {
        SupportRequest sr1 = buildSupportRequest(1L, "Hỏi giá giặt vest", SupportStatus.PENDING);
        when(supportRequestRepository.findByStatusOrderByCreatedAtDesc(SupportStatus.PENDING))
                .thenReturn(List.of(sr1));

        List<SupportRequestResponse> result = supportRequestService.findAll("PENDING");

        assertEquals(1, result.size());
        assertEquals(SupportStatus.PENDING.name(), result.get(0).getStatus());
        verify(supportRequestRepository, times(1)).findByStatusOrderByCreatedAtDesc(SupportStatus.PENDING);
    }

    @Test
    void findAll_statusKhongHopLe_baoLoi() {
        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> supportRequestService.findAll("UNKNOWN_STATUS"));
        assertTrue(ex.getMessage().contains("Trạng thái không hợp lệ"));
    }

    @Test
    void findByCustomer_chiTraYeuCauCuaDungKhach() {
        SupportRequest sr = buildSupportRequest(1L, "Hỗ trợ giặt ủi", SupportStatus.PENDING);
        Customer customer = new Customer();
        customer.setId(5L);
        customer.setName("Nguyễn Văn A");
        sr.setCustomer(customer);

        when(supportRequestRepository.findByCustomerIdOrderByCreatedAtDesc(5L)).thenReturn(List.of(sr));

        List<SupportRequestResponse> result = supportRequestService.findByCustomer(5L);

        assertEquals(1, result.size());
        assertEquals(5L, result.get(0).getCustomerId());
        assertEquals("Nguyễn Văn A", result.get(0).getCustomerName());
        verify(supportRequestRepository, times(1)).findByCustomerIdOrderByCreatedAtDesc(5L);
    }

    @Test
    void respond_nhanVienTraLoi_trangThaiDoiDungVaCapNhatResolvedAt() {
        SupportRequest sr = buildSupportRequest(1L, "Thắc mắc đơn hàng", SupportStatus.PENDING);
        Employee employee = new Employee();
        employee.setId(10L);
        employee.setName("Nhân viên tư vấn");

        SupportRespondRequest request = new SupportRespondRequest();
        request.setEmployeeId(10L);
        request.setResponse("Đã giải quyết thỏa đáng");
        request.setStatus("RESOLVED");

        when(supportRequestRepository.findById(1L)).thenReturn(Optional.of(sr));
        when(employeeRepository.findById(10L)).thenReturn(Optional.of(employee));
        when(supportRequestRepository.save(any(SupportRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));

        SupportRequestResponse response = supportRequestService.respond(1L, request);

        assertNotNull(response);
        assertEquals("RESOLVED", response.getStatus());
        assertTrue(response.getResponse().endsWith("] Đã giải quyết thỏa đáng"));
        assertEquals(10L, response.getHandledById());
        assertEquals("Nhân viên tư vấn", response.getHandledByName());
        assertNotNull(response.getResolvedAt());
        verify(supportRequestRepository, times(1)).save(sr);
    }

    @Test
    void respond_khongGoiStatus_macDinhProcessing() {
        SupportRequest sr = buildSupportRequest(1L, "Cần kiểm tra đồ", SupportStatus.PENDING);
        Employee employee = new Employee();
        employee.setId(10L);

        SupportRespondRequest request = new SupportRespondRequest();
        request.setEmployeeId(10L);
        request.setResponse("Đang kiểm tra kho");
        request.setStatus(null);

        when(supportRequestRepository.findById(1L)).thenReturn(Optional.of(sr));
        when(employeeRepository.findById(10L)).thenReturn(Optional.of(employee));
        when(supportRequestRepository.save(any(SupportRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));

        SupportRequestResponse response = supportRequestService.respond(1L, request);

        assertEquals("PROCESSING", response.getStatus());
        assertNull(response.getResolvedAt());
    }

    @Test
    void respond_idKhongTonTai_traVeNull() {
        when(supportRequestRepository.findById(999L)).thenReturn(Optional.empty());

        SupportRespondRequest request = new SupportRespondRequest();
        request.setEmployeeId(10L);

        SupportRequestResponse response = supportRequestService.respond(999L, request);

        assertNull(response);
        verify(supportRequestRepository, never()).save(any());
    }

    @Test
    void reply_khachNhanThemKhiDangXuLy_giuNguyenProcessing() {
        SupportRequest sr = buildSupportRequest(1L, "Hỗ trợ gấp", SupportStatus.PROCESSING);
        sr.setCustomerReply("[10:00 28/11] Tin nhắn trước");

        when(supportRequestRepository.findById(1L)).thenReturn(Optional.of(sr));
        when(supportRequestRepository.save(any(SupportRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));

        SupportRequestResponse response = supportRequestService.reply(1L, "Shop ơi kiểm tra giúp em với");

        assertNotNull(response);
        assertEquals(SupportStatus.PROCESSING.name(), response.getStatus());
        assertNull(response.getResolvedAt());
        assertTrue(response.getCustomerReply().contains("[10:00 28/11] Tin nhắn trước"));
        assertTrue(response.getCustomerReply().contains("Shop ơi kiểm tra giúp em với"));
        verify(supportRequestRepository, times(1)).save(sr);
    }

    @Test
    void reply_khachNhanThemKhiDaXuLy_chuyenVeProcessing() {
        SupportRequest sr = buildSupportRequest(1L, "Hỏi lại", SupportStatus.RESOLVED);
        sr.setResolvedAt(LocalDateTime.now());

        when(supportRequestRepository.findById(1L)).thenReturn(Optional.of(sr));
        when(supportRequestRepository.save(any(SupportRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));

        SupportRequestResponse response = supportRequestService.reply(1L, "Mình muốn hỏi thêm");

        assertEquals(SupportStatus.PROCESSING.name(), response.getStatus());
        assertNull(response.getResolvedAt());
    }

    @Test
    void findAll_qua10PhutNhanVienChuaTraLoi_tuDongChuyenVePending() {
        SupportRequest sr = buildSupportRequest(1L, "Chờ quá 10 phút", SupportStatus.PROCESSING);
        LocalDateTime oldTime = LocalDateTime.now().minusMinutes(11);
        sr.setCreatedAt(oldTime.minusMinutes(5));
        sr.setResponse("[" + oldTime.minusMinutes(2).format(java.time.format.DateTimeFormatter.ofPattern("HH:mm:ss dd/MM")) + "] Đang kiểm tra");
        sr.setCustomerReply("[" + oldTime.format(java.time.format.DateTimeFormatter.ofPattern("HH:mm:ss dd/MM")) + "] Dạ em chờ ạ");

        when(supportRequestRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(sr));
        when(supportRequestRepository.save(any(SupportRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));

        List<SupportRequestResponse> result = supportRequestService.findAll(null);

        assertEquals(1, result.size());
        assertEquals(SupportStatus.PENDING.name(), result.get(0).getStatus());
        verify(supportRequestRepository, times(1)).save(sr);
    }

    @Test
    void findAll_khachChuaNhanThem_khongTuDongChuyenVePending() {
        SupportRequest sr = buildSupportRequest(4L, "Đang xử lý từ dữ liệu mẫu", SupportStatus.PROCESSING);
        sr.setCreatedAt(LocalDateTime.now().minusHours(2));
        sr.setResponse("Tiệm đang kiểm tra lại");
        sr.setCustomerReply(null);

        when(supportRequestRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(sr));

        List<SupportRequestResponse> result = supportRequestService.findAll(null);

        assertEquals(1, result.size());
        assertEquals(SupportStatus.PROCESSING.name(), result.get(0).getStatus());
        verify(supportRequestRepository, never()).save(any());
    }

    @Test
    void reply_tinNhanRong_baoLoi() {
        SupportRequest sr = buildSupportRequest(1L, "Hỗ trợ gấp", SupportStatus.PENDING);
        when(supportRequestRepository.findById(1L)).thenReturn(Optional.of(sr));

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> supportRequestService.reply(1L, "   "));
        assertEquals("Nhập nội dung tin nhắn", ex.getMessage());
    }

    @Test
    void create_thanhCong() {
        Customer customer = new Customer();
        customer.setId(2L);
        customer.setName("Lê Văn C");

        SupportRequestRequest req = new SupportRequestRequest();
        req.setCustomerId(2L);
        req.setTitle("Hỏi thời gian giao hàng");
        req.setContent("Đơn hàng của tôi khi nào nhận được?");

        when(customerRepository.findById(2L)).thenReturn(Optional.of(customer));
        when(supportRequestRepository.save(any(SupportRequest.class))).thenAnswer(invocation -> {
            SupportRequest s = invocation.getArgument(0);
            s.setId(10L);
            return s;
        });

        SupportRequestResponse res = supportRequestService.create(req);

        assertNotNull(res);
        assertEquals("Hỏi thời gian giao hàng", res.getTitle());
        assertEquals("Đơn hàng của tôi khi nào nhận được?", res.getContent());
        assertEquals(SupportStatus.PENDING.name(), res.getStatus());
        assertEquals(2L, res.getCustomerId());
        verify(supportRequestRepository, times(1)).save(any(SupportRequest.class));
    }

    @Test
    void create_thatBaiKhiThieuThongTin() {
        SupportRequestRequest req = new SupportRequestRequest();

        assertThrows(IllegalArgumentException.class, () -> supportRequestService.create(req));

        req.setCustomerId(1L);
        assertThrows(IllegalArgumentException.class, () -> supportRequestService.create(req));

        req.setTitle("Tiêu đề");
        assertThrows(IllegalArgumentException.class, () -> supportRequestService.create(req));
    }

    private SupportRequest buildSupportRequest(Long id, String title, SupportStatus status) {
        SupportRequest sr = new SupportRequest();
        sr.setId(id);
        sr.setTitle(title);
        sr.setContent("Nội dung yêu cầu");
        sr.setStatus(status);
        sr.setCreatedAt(LocalDateTime.now());
        return sr;
    }
}
