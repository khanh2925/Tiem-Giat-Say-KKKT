package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

import lombok.Getter;
import lombok.Setter;
import java.time.LocalDate;

import java.util.List;

// Dữ liệu gửi lên khi tạo đơn (online hoặc tại quầy)
@Getter
@Setter
public class OrderRequest {
    private Long customerId;         // null nếu là khách vãng lai (tạo tại quầy)
    private String customerName;
    private String customerPhone;
    private Boolean isPickup;        // true: shipper tới nhà lấy đồ
    private Boolean isDelivery;      // true: giặt xong shipper giao tận nhà
    private LocalDate pickupDate;    // ngày + buổi hẹn lấy / mang đồ tới (đặt online)
    private Long pickupSessionId;
    private LocalDate returnDate;    // ngày + buổi hẹn giao lại (bắt buộc khi giao tận nhà)
    private Long returnSessionId;
    private String receiverName;
    private String receiverPhone;
    private String receiverStreet;
    private Long deliveryAreaId;     // null nếu khách nhận tại quầy
    private Long addressId;          // địa chỉ trong sổ địa chỉ của khách (server tự tra đường + phường)
    private Boolean fromCart;        // mặc định true khi đặt online (trừ đơn nháp từ chatbot = false)
    private Long receivingStaffId;   // bắt buộc khi tạo đơn tại quầy
    private Long promotionId;        // null nếu không áp dụng khuyến mãi
    private String note;
    private List<OrderItemRequest> items;
}
