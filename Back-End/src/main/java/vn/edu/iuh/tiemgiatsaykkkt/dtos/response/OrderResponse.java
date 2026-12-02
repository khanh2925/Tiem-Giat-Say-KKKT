package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import lombok.Getter;
import lombok.Setter;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

// Dữ liệu trả về cho Front-End (không trả thẳng entity để tránh JSON lặp vô hạn)
@Getter
@Setter
public class OrderResponse {
    private Long id;
    private OrderStatus status;
    private double totalPrice;
    private double shippingFee;
    private String note;
    private Boolean isPickup;
    private Boolean isDelivery;
    private LocalDate pickupDate;
    private String pickupSessionName;      // "Sáng (08:00–11:00)"
    private Long pickupSessionId;
    private Long returnSessionId;
    private LocalDate returnDate;
    private String returnSessionName;
    private LocalDateTime receivedDate;
    private LocalDateTime returnedDate;
    private LocalDateTime readyDate;
    private Integer waitingDays;           // số ngày đồ giặt xong nằm ở tiệm chờ khách (null nếu không chờ)
    private boolean overdue;               // quá hạn giữ đồ (R15)
    private int failedReturns;             // số lần giao hụt (đơn đã thôi giao tận nhà, chờ khách tới quầy)
    private Long customerId;
    private String customerName;
    private String customerPhone;
    private String receiverName;
    private String receiverPhone;
    private String receiverStreet;
    private String deliveryAreaName;
    private String receivingStaffName;
    // Shipper lấy / giao: lượt đã xong, không thì lượt đang mở, không thì lượt hụt gần nhất (null: không có lượt nào)
    private String pickupShipper;
    private String pickupTrip;            // DELIVERED, ASSIGNED, DELIVERING, FAILED
    private String returnShipper;
    private String returnTrip;
    private Long promotionId;
    private String promotionName;
    private double discountAmount;
    private List<OrderItemResponse> items;
    private List<OrderImageResponse> images;   // ảnh tiếp nhận
    private boolean masked;                    // bản tra cứu công khai: đã che tên, bỏ địa chỉ, SĐT, số tiền, ghi chú, ảnh
}
