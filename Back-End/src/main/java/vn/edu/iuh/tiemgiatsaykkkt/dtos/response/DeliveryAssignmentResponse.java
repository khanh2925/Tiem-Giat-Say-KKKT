package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import lombok.Getter;
import lombok.Setter;
import vn.edu.iuh.tiemgiatsaykkkt.enums.DeliveryStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
public class DeliveryAssignmentResponse {
    private Long id;
    private LocalDate expectedDeliveryDate;
    private LocalDateTime deliveredAt;
    private DeliveryStatus deliveryStatus;
    private String assignmentType;
    private Long orderId;
    private OrderStatus orderStatus;
    private Double totalPrice;
    private boolean paymentReceived;
    private boolean payosPending;
    private String customerName;
    private String customerPhone;
    private String receiverName;
    private String receiverPhone;
    private String receiverAddress;
    private String orderNote;
    private List<String> items;      // đồ trong đơn, đã ghép tên × số lượng
    private Long shipperId;
    private String shipperName;
    private String shipperPhone;
    private Long sessionId;
    private String sessionName;
    private Long deliveryAreaId;
    private String deliveryAreaName;
    private List<String> imageUrls;
    private String message;
}
