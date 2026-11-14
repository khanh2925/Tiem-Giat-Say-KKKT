package vn.edu.iuh.tiemgiatsaykkkt.ai.tools;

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
public class OrderTools {

    private final OrderService orderService;

    public OrderTools(OrderService orderService) {
        this.orderService = orderService;
    }

    @Tool(description = "Tra cứu một đơn hàng theo mã đơn (số). Trả về trạng thái, các dịch vụ trong đơn và tổng tiền.")
    public String traCuuDon(@ToolParam(description = "Mã đơn hàng, ví dụ 3") Long maDon) {
        OrderResponse order = orderService.findById(maDon);
        if (order == null) {
            return "Không có đơn hàng số " + maDon + ".";
        }
        return moTaDon(order);
    }

    @Tool(description = "Lấy danh sách đơn hàng của chính khách đang trò chuyện. Dùng khi khách hỏi 'đơn của tôi', 'đồ của tôi tới đâu rồi'.")
    public String donCuaToi(ToolContext toolContext) {
        // customerId do server đặt vào toolContext lúc gọi chat, khách không tự khai được -> không xem được đơn người khác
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
            sb.append("- ").append(moTaDon(order)).append("\n");
        }
        return sb.toString();
    }

    // Gom thông tin 1 đơn thành 1 dòng chữ để Gemini đọc
    private String moTaDon(OrderResponse order) {
        StringBuilder sb = new StringBuilder();
        sb.append("Đơn số ").append(order.getId())
          .append(", trạng thái: ").append(tenTrangThai(order.getStatus()))
          .append(", tổng tiền ").append(String.format("%,.0f", order.getTotalPrice())).append(" đ");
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
        sb.append(". Dịch vụ: ");
        if (order.getItems() != null) for (OrderItemResponse item : order.getItems()) {
            sb.append(item.getServiceName()).append(" x").append(item.getQuantity()).append(" ").append(item.getUnit()).append("; ");
        }
        if (order.getReturnedDate() != null) {
            sb.append("Đã trả đồ ngày ").append(order.getReturnedDate().toLocalDate()).append(".");
        }
        return sb.toString();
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
