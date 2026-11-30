package vn.edu.iuh.tiemgiatsaykkkt.orderlog;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliveryAssignment;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.DeliveryAssignmentRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.OrderRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.UserRepository;
import vn.edu.iuh.tiemgiatsaykkkt.security.CurrentUser;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

// Ghi / đọc nhật ký đơn trong MongoDB
@Slf4j
@Service
@RequiredArgsConstructor
public class OrderLogService {

    private final OrderLogRepository repository;
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final DeliveryAssignmentRepository deliveryAssignmentRepository;
    private final CurrentUser me;

    // Tên trạng thái hiện trên dòng thời gian (khớp Front-End constants/status.js)
    public static final Map<OrderStatus, String> STATUS_LABEL = Map.of(
            OrderStatus.PENDING, "Chờ tiếp nhận", OrderStatus.PENDING_PAYMENT, "Đã nhận – chờ kiểm",
            OrderStatus.PROCESSING, "Đang giặt sấy", OrderStatus.READY_FOR_PICKUP, "Đã xong – chờ nhận",
            OrderStatus.DELIVERING, "Đang giao hàng", OrderStatus.SHIPPED, "Đã giao",
            OrderStatus.COMPLETED, "Hoàn tất", OrderStatus.FAILED, "Giao thất bại", OrderStatus.CANCELLED, "Đã hủy");

    public List<OrderLog> findByOrder(Long orderId) {
        return repository.findByOrderIdOrderByAtAsc(orderId);
    }

    @Transactional(readOnly = true)
    public boolean canReadOrder(Long orderId) {
        Order order = orderRepository.findById(orderId).orElse(null);
        if (order == null) {
            return false;
        }
        if (me.is("SHIPPER")) {
            Long shipperId = me.id();
            if (shipperId == null || !deliveryAssignmentRepository.existsByOrderIdAndDeliveryStaffId(orderId, shipperId)) {
                throw new AccessDeniedException("Không phải đơn bạn lấy / giao");
            }
        } else {
            me.checkCustomer(order.getCustomer() == null ? null : order.getCustomer().getId());
        }
        return true;
    }

    public void log(Long orderId, String type, String message) {
        log(orderId, type, message, Map.of());
    }

    // Ghi 1 dòng nhật ký, kèm người đang đăng nhập.
    // Hai CSDL không chung giao dịch: đang trong giao dịch MariaDB thì chờ MariaDB lưu thành công (afterCommit) mới ghi
    // sang MongoDB, để đơn lỗi / bị hủy giữa chừng thì không có nhật ký "ma". MongoDB tắt thì chỉ thiếu nhật ký, đơn vẫn chạy.
    public void log(Long orderId, String type, String message, Map<String, Object> data) {
        if (orderId == null) return;
        OrderLog entry = new OrderLog();
        entry.setOrderId(orderId);
        entry.setType(type);
        entry.setMessage(message);
        entry.setData(data);
        entry.setActorId(me.id());
        entry.setActorRole(me.role());
        if (me.id() != null) userRepository.findById(me.id()).ifPresent(u -> entry.setActorName(u.getName()));
        entry.setAt(LocalDateTime.now());

        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() { save(entry); }
            });
        } else {
            save(entry);
        }
    }

    // Tiệm đóng lượt của shipper (khách tự mang tới, khách tới quầy lấy, hủy đơn): mỗi lượt một dòng UNASSIGN,
    // data.assignmentId để màn shipper tìm đúng lý do và báo cho shipper đang giữ lượt đó.
    public void logClosedTrips(Long orderId, List<DeliveryAssignment> closed, String reason) {
        for (DeliveryAssignment a : closed) {
            String who = a.getDeliveryStaff() == null ? "" : " của shipper " + a.getDeliveryStaff().getName();
            String trip = "PICKUP".equals(a.getAssignmentType()) ? "lấy đồ" : "giao đồ";
            log(orderId, "UNASSIGN", "Hủy lượt " + trip + who + ": " + reason, Map.of("assignmentId", a.getId()));
        }
    }

    private void save(OrderLog entry) {
        try {
            repository.save(entry);
        } catch (Exception e) {
            log.warn("Không ghi được nhật ký đơn {} vào MongoDB: {}", entry.getOrderId(), e.getMessage());
        }
    }
}
