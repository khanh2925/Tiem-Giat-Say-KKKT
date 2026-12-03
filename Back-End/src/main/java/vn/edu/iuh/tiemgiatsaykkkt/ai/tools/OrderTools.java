package vn.edu.iuh.tiemgiatsaykkkt.ai.tools;

import lombok.RequiredArgsConstructor;
import org.springframework.ai.chat.model.ToolContext;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.stereotype.Component;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.OrderItemResponse;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.OrderResponse;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.services.OrderService;

import java.util.List;

/**
 * Tool về đơn hàng cho chatbot (phần Khôi).
 *
 * Mỗi hàm @Tool là một "công cụ" Gemini được phép gọi. Gemini đọc description để biết khi nào cần gọi,
 * Spring AI gọi hàm Java thật, lấy kết quả (chuỗi) đưa lại cho Gemini viết câu trả lời.
 * Nhờ vậy số liệu là số thật trong DB, bot không bịa.
 */
@Component
@RequiredArgsConstructor
public class OrderTools {

    private final OrderService orderService;

    @Tool(description = "Tra cứu một đơn hàng theo mã đơn (số). Khách đã đăng nhập chỉ cần mã đơn; khách chưa đăng nhập phải cho thêm số điện thoại đặt đơn. Trả về trạng thái, các dịch vụ trong đơn và tổng tiền.")
    public String traCuuDon(@ToolParam(description = "Mã đơn hàng, ví dụ 3") Long maDon,
                            @ToolParam(description = "Số điện thoại đặt đơn, chỉ cần khi khách chưa đăng nhập", required = false) String soDienThoai,
                            ToolContext toolContext) {
        OrderResponse order = orderService.findById(maDon);
        // Chỉ trả đơn khi đúng chủ: đơn của khách đang đăng nhập, hoặc người hỏi biết đúng số điện thoại đặt đơn.
        // Đơn không có và đơn của người khác trả cùng một câu để không dò ra số đơn nào có thật.
        boolean chuDon = order != null && laDonCuaKhach(order, toolContext);
        if (order == null || !(chuDon || dungSoDienThoai(order, soDienThoai))) {
            return "Không tìm thấy đơn số " + maDon + " của khách. Nếu chưa đăng nhập, hãy hỏi số điện thoại đã dùng khi đặt đơn.";
        }
        // Chỉ biết SĐT (chưa đăng nhập) thì giống trang tra cứu công khai: báo tiến độ, không báo số tiền
        return chuDon ? moTaDon(order, true)
                : moTaDon(order, false) + " (Số tiền chỉ báo khi khách đăng nhập tài khoản đặt đơn.)";
    }

    private boolean laDonCuaKhach(OrderResponse order, ToolContext toolContext) {
        Object id = toolContext.getContext().get("customerId");
        return id != null && order.getCustomerId() != null && order.getCustomerId().equals(Long.parseLong(String.valueOf(id)));
    }

    private boolean dungSoDienThoai(OrderResponse order, String soDienThoai) {
        String nhap = soDienThoai == null ? "" : soDienThoai.replaceAll("\\D", "");
        String that = order.getCustomerPhone() == null ? "" : order.getCustomerPhone().replaceAll("\\D", "");
        return nhap.length() >= 9 && nhap.equals(that);
    }

    @Tool(description = "Lấy danh sách đơn hàng của chính khách đang trò chuyện. Dùng khi khách hỏi 'đơn của tôi', 'đồ của tôi tới đâu rồi'.")
    public String donCuaToi(ToolContext toolContext) {
        // customerId do server đặt vào toolContext lúc gọi chat (ChatService), khách không tự khai được
        Object id = toolContext.getContext().get("customerId");
        if (id == null || Long.parseLong(String.valueOf(id)) <= 0) {
            return "Khách chưa đăng nhập nên chưa xem được đơn. Hãy mời khách đăng nhập hoặc cho mã đơn cụ thể.";
        }
        List<OrderResponse> orders = orderService.findByCustomer(Long.parseLong(String.valueOf(id)));
        if (orders.isEmpty()) {
            return "Khách này chưa có đơn hàng nào.";
        }
        StringBuilder sb = new StringBuilder("Khách có " + orders.size() + " đơn:\n");
        for (OrderResponse order : orders) {
            sb.append("- ").append(moTaDon(order, true)).append("\n");
        }
        return sb.toString();
    }

    // Gom thông tin 1 đơn thành 1 dòng chữ để Gemini đọc (coTien = false: bỏ hết số tiền)
    private String moTaDon(OrderResponse order, boolean coTien) {
        StringBuilder sb = new StringBuilder();
        sb.append("Đơn số ").append(order.getId())
          .append(", trạng thái: ").append(tenTrangThai(order.getStatus()));
        if (coTien) themTien(sb, order);
        sb.append(". Dịch vụ: ");
        if (order.getItems() != null) for (OrderItemResponse item : order.getItems()) {
            sb.append(item.getServiceName()).append(" x").append(item.getQuantity()).append(" ").append(item.getUnit()).append("; ");
        }
        if (order.getReturnedDate() != null) {
            sb.append("Đã trả đồ ngày ").append(order.getReturnedDate().toLocalDate()).append(".");
        }
        return sb.toString();
    }

    private void themTien(StringBuilder sb, OrderResponse order) {
        sb.append(", tổng tiền ").append(String.format("%,.0f", order.getTotalPrice())).append(" đ");
        if (order.getDiscountAmount() > 0) {
            sb.append(" (đã giảm ").append(String.format("%,.0f", order.getDiscountAmount())).append(" đ");
            if (order.getPromotionName() != null) {
                sb.append(" theo ưu đãi \"").append(order.getPromotionName()).append("\"");
            }
            sb.append(")");
        }
        if (order.getShippingFee() > 0) {
            sb.append(" (đã gồm phí giao nhận ").append(String.format("%,.0f", order.getShippingFee())).append(" đ)");
        }
    }

    private String tenTrangThai(OrderStatus status) {
        if (status == null) return "không rõ";
        switch (status) {
            case PENDING: return "chờ tiệm tiếp nhận đồ";
            case PENDING_PAYMENT: return "đã nhận đồ, chờ xử lý";
            case PROCESSING: return "đang giặt";
            case READY_FOR_PICKUP: return "đã xong, sẵn sàng trả";
            case DELIVERING: return "đang giao";
            case SHIPPED: return "đã giao";
            case COMPLETED: return "hoàn thành";
            case FAILED: return "giao không thành công";
            case CANCELLED: return "đã huỷ";
            default: return status.name();
        }
    }
}
