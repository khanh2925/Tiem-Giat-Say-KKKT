package vn.edu.iuh.tiemgiatsaykkkt.ai.tools;

import lombok.RequiredArgsConstructor;
import org.springframework.ai.chat.model.ToolContext;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.stereotype.Component;
import vn.edu.iuh.tiemgiatsaykkkt.ai.chat.DonNhap;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.OrderItemRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.OrderRequest;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Address;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliverySession;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Service;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.AddressRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.DeliverySessionRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.ServiceRepository;

import java.text.DecimalFormat;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Tool đặt đơn qua chatbot.
 *
 * Tool này CHỈ SOẠN ĐƠN NHÁP, không lưu gì vào DB. Đơn nháp được bỏ vào "hộp" donNhap trong toolContext,
 * ChatService lấy ra trả kèm câu trả lời, khung chat hiện thẻ có nút "Đặt đơn này".
 * Khách tự bấm nút thì đơn mới được tạo, nên AI hiểu sai cũng không đặt nhầm được.
 *
 * Bản đơn giản: 1 dịch vụ, khách tự mang đồ tới tiệm hoặc shipper tới lấy; giặt xong khách tới tiệm nhận.
 */
@Component
@RequiredArgsConstructor
public class DatDonTools {

    private final ServiceRepository serviceRepository;
    private final DeliverySessionRepository sessionRepository;
    private final AddressRepository addressRepository;

    private static final DateTimeFormatter NGAY = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    @Tool(description = "Soạn đơn nháp khi khách muốn đặt giặt. Cần đủ: dịch vụ, số lượng, ngày, buổi, lấy tận nhà hay tự mang tới. "
            + "Tool chỉ tính tiền tạm, CHƯA đặt đơn: khách phải bấm nút 'Đặt đơn này' hiện dưới tin nhắn.")
    public String nhapDon(@ToolParam(description = "Tên dịch vụ, ví dụ 'Giặt sấy'") String dichVu,
                          @ToolParam(description = "Số kg hoặc số món") double soLuong,
                          @ToolParam(description = "Ngày hẹn, dạng yyyy-MM-dd") String ngay,
                          @ToolParam(description = "Tên buổi hẹn, ví dụ 'Sáng'") String buoi,
                          @ToolParam(description = "true: shipper tới nhà lấy đồ; false: khách tự mang đồ tới tiệm") boolean layTanNha,
                          ToolContext toolContext) {
        // 1. Phải đăng nhập (customerId do server đặt, khách không tự khai được)
        long customerId = Long.parseLong(String.valueOf(toolContext.getContext().getOrDefault("customerId", 0L)));
        if (customerId <= 0) {
            return "Khách chưa đăng nhập. Mời khách đăng nhập để đặt đơn.";
        }

        // 2. Dịch vụ phải có và đang bán
        Service service = timDichVu(dichVu);
        if (service == null) {
            return "Không có dịch vụ '" + dichVu + "'. Các dịch vụ đang nhận: " + tenCacDichVu();
        }
        if (soLuong <= 0) {
            return "Số lượng phải lớn hơn 0.";
        }

        // 3. Ngày + buổi phải hợp lệ và chưa qua
        LocalDate date;
        try {
            date = LocalDate.parse(ngay);
        } catch (Exception e) {
            return "Ngày '" + ngay + "' không hợp lệ, cần dạng yyyy-MM-dd.";
        }
        DeliverySession session = timBuoi(buoi);
        if (session == null) {
            return "Không có buổi '" + buoi + "'. Các buổi: " + tenCacBuoi();
        }
        if (!LocalDateTime.of(date, session.getStartTime()).isAfter(LocalDateTime.now())) {
            return "Buổi " + session.getName() + " ngày " + date + " đã qua, hỏi khách chọn buổi khác.";
        }

        // 4. Lấy tận nhà thì dùng địa chỉ đã lưu của khách (ưu tiên địa chỉ mặc định)
        Address address = null;
        double phiShip = 0;
        if (layTanNha) {
            address = diaChiCuaKhach(customerId);
            if (address == null) {
                return "Khách chưa lưu địa chỉ nên chưa lấy tận nhà được. Mời khách thêm địa chỉ ở trang Đặt lịch, hoặc tự mang đồ tới tiệm.";
            }
            phiShip = address.getDeliveryArea().getFeePerTurn();
        }

        // 5. Gom thành đúng dữ liệu trang Đặt lịch gửi lên POST /api/orders
        OrderItemRequest item = new OrderItemRequest();
        item.setServiceId(service.getId());
        item.setQuantity(soLuong);

        OrderRequest request = new OrderRequest();
        request.setCustomerId(customerId);
        request.setIsPickup(layTanNha);
        request.setIsDelivery(false);
        request.setPickupDate(date);
        request.setPickupSessionId(session.getId());
        if (address != null) {
            request.setReceiverStreet(address.getAddress());
            request.setDeliveryAreaId(address.getDeliveryArea().getId());
        }
        request.setNote("Đặt qua trợ lý chat");
        request.setFromCart(false);
        request.setItems(List.of(item));

        double tamTinh = service.getPrice() * soLuong + phiShip;
        String hen = session.getName() + " " + date.format(NGAY) + " (" + session.getStartTime() + "–" + session.getEndTime() + ")";
        String noiLay = address != null
                ? address.getAddress() + ", " + address.getDeliveryArea().getName()
                : "Khách tự mang tới tiệm";
        String tenDichVu = service.getName() + " × " + new DecimalFormat("0.#").format(soLuong) + " " + service.getUnit().toLowerCase();   // 5.0 -> "5"

        // 6. Bỏ đơn nháp vào hộp để ChatService trả về cho khung chat
        hopDonNhap(toolContext).set(new DonNhap(tenDichVu, hen, noiLay, tamTinh, request));

        return "Đã soạn đơn nháp: " + tenDichVu + ", hẹn " + hen + ", " + noiLay
                + ", tạm tính " + String.format("%,.0f", tamTinh) + " đ (tiệm cân lại khi nhận đồ). "
                + "Đơn CHƯA được đặt: nhắc khách bấm nút 'Đặt đơn này' bên dưới để xác nhận.";
    }

    @SuppressWarnings("unchecked")
    private AtomicReference<DonNhap> hopDonNhap(ToolContext toolContext) {
        Object hop = toolContext.getContext().get("donNhap");
        return hop != null ? (AtomicReference<DonNhap>) hop : new AtomicReference<>();
    }

    private Service timDichVu(String ten) {
        List<Service> active = serviceRepository.findAll().stream().filter(s -> Boolean.TRUE.equals(s.getIsActive())).toList();
        for (Service s : active) {
            if (boDau(s.getName()).equals(boDau(ten))) return s;        // trùng tên
        }
        for (Service s : active) {
            if (boDau(s.getName()).contains(boDau(ten))) return s;      // tên gần đúng
        }
        return null;
    }

    private DeliverySession timBuoi(String ten) {
        return sessionRepository.findAll().stream()
                .filter(s -> Boolean.TRUE.equals(s.getIsActive()) && boDau(s.getName()).contains(boDau(ten)))
                .findFirst().orElse(null);
    }

    private Address diaChiCuaKhach(long customerId) {
        List<Address> list = addressRepository.findByCustomerId(customerId).stream()
                .filter(a -> a.getDeliveryArea() != null && Boolean.TRUE.equals(a.getDeliveryArea().getIsActive())).toList();
        return list.stream().filter(a -> Boolean.TRUE.equals(a.getIsDefault())).findFirst()
                .orElse(list.isEmpty() ? null : list.get(0));
    }

    private String tenCacDichVu() {
        return String.join(", ", serviceRepository.findAll().stream()
                .filter(s -> Boolean.TRUE.equals(s.getIsActive())).map(Service::getName).toList());
    }

    private String tenCacBuoi() {
        return String.join(", ", sessionRepository.findAll().stream()
                .filter(s -> Boolean.TRUE.equals(s.getIsActive())).map(s -> s.getName() + " " + s.getStartTime()).toList());
    }

    // bỏ dấu, chữ thường: "Giặt Sấy" ~ "giat say"
    private String boDau(String s) {
        if (s == null) return "";
        return Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}", "")
                .replace("đ", "d").replace("Đ", "D").toLowerCase().trim();
    }
}
