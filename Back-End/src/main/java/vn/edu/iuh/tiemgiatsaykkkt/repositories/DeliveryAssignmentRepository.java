package vn.edu.iuh.tiemgiatsaykkkt.repositories;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliveryAssignment;
import vn.edu.iuh.tiemgiatsaykkkt.enums.DeliveryStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface DeliveryAssignmentRepository extends JpaRepository<DeliveryAssignment, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT da FROM DeliveryAssignment da WHERE da.id = :id")
    Optional<DeliveryAssignment> findByIdForUpdate(@Param("id") Long id);

    List<DeliveryAssignment> findByDeliveryStaffId(Long staffId);

    List<DeliveryAssignment> findByOrderId(Long orderId);

    // Mọi lượt lấy/giao của nhiều đơn một lần (kèm shipper), dùng cho danh sách đơn
    @Query("SELECT da FROM DeliveryAssignment da LEFT JOIN FETCH da.deliveryStaff WHERE da.order.id IN :orderIds")
    List<DeliveryAssignment> findByOrderIdsWithStaff(@Param("orderIds") Collection<Long> orderIds);

    boolean existsByOrderIdAndDeliveryStaffId(Long orderId, Long deliveryStaffId);

    // Đóng các lượt còn mở của đơn (type = null: mọi loại) khi tiệm xử lý thay shipper hoặc hủy đơn,
    // để lượt không nằm treo trong danh sách của shipper: chưa đi thì xóa, đang đi thì đánh dấu không thành.
    // Trả về các lượt vừa đóng để ghi nhật ký báo cho shipper.
    default List<DeliveryAssignment> closeOpen(Long orderId, String type) {
        List<DeliveryAssignment> closed = new java.util.ArrayList<>();
        for (DeliveryAssignment a : findByOrderId(orderId)) {
            if (type != null && !type.equals(a.getAssignmentType())) continue;
            if (a.getDeliveryStatus() == DeliveryStatus.ASSIGNED) { closed.add(a); delete(a); }
            else if (a.getDeliveryStatus() == DeliveryStatus.DELIVERING) { a.setDeliveryStatus(DeliveryStatus.FAILED); save(a); closed.add(a); }
        }
        return closed;
    }

    long countByOrderIdAndAssignmentTypeAndDeliveryStatus(Long orderId, String assignmentType, DeliveryStatus deliveryStatus);

    interface OrderAssignmentCount {
        Long getOrderId();
        int getCount();
    }

    @Query("SELECT da.order.id AS orderId, count(da) AS count FROM DeliveryAssignment da " +
           "WHERE da.order.id IN :orderIds AND da.assignmentType = :type AND da.deliveryStatus = :status GROUP BY da.order.id")
    List<OrderAssignmentCount> countByOrdersAndTypeAndStatus(@Param("orderIds") Collection<Long> orderIds,
            @Param("type") String type, @Param("status") DeliveryStatus status);

    // Đơn đã có lượt cùng loại đang ở một trong các trạng thái này chưa (dùng chặn phân công trùng)
    boolean existsByOrderIdAndAssignmentTypeAndDeliveryStatusIn(Long orderId, String assignmentType, Collection<DeliveryStatus> statuses);

    long countByDeliveryStaffIdAndDeliveryStatusIn(Long deliveryStaffId, Collection<DeliveryStatus> statuses);

    @EntityGraph(attributePaths = {"order.customer", "order.deliveryArea", "order.payment",
            "deliveryStaff", "deliverySession", "deliveryArea"})
    @Query("SELECT da FROM DeliveryAssignment da WHERE " +
           "(:staffId IS NULL OR da.deliveryStaff.id = :staffId) AND " +
           "(:date IS NULL OR da.expectedDeliveryDate = :date) AND " +
           "(:sessionId IS NULL OR da.deliverySession.id = :sessionId) AND " +
           "(:assignmentType IS NULL OR da.assignmentType = :assignmentType) AND " +
           "(:status IS NULL OR da.deliveryStatus = :status)")
    List<DeliveryAssignment> findTasks(
            @Param("staffId") Long staffId,
            @Param("date") LocalDate date,
            @Param("sessionId") Long sessionId,
            @Param("assignmentType") String assignmentType,
            @Param("status") DeliveryStatus status
    );

    @EntityGraph(attributePaths = {"order.customer", "order.deliveryArea", "order.payment",
            "deliveryStaff", "deliverySession", "deliveryArea"})
    @Query("SELECT da FROM DeliveryAssignment da WHERE " +
           "(:staffId IS NULL OR da.deliveryStaff.id = :staffId) AND " +
           "(:fromDate IS NULL OR da.expectedDeliveryDate >= :fromDate) AND " +
           "(:toDate IS NULL OR da.expectedDeliveryDate <= :toDate) AND " +
           "(:sessionId IS NULL OR da.deliverySession.id = :sessionId) AND " +
           "(:assignmentType IS NULL OR da.assignmentType = :assignmentType) AND " +
           "(:status IS NULL OR da.deliveryStatus = :status) " +
           "ORDER BY da.expectedDeliveryDate DESC, da.id DESC")
    List<DeliveryAssignment> findHistory(
            @Param("staffId") Long staffId,
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            @Param("sessionId") Long sessionId,
            @Param("assignmentType") String assignmentType,
            @Param("status") DeliveryStatus status
    );

    @Query("SELECT da FROM DeliveryAssignment da JOIN FETCH da.deliveryStaff " +
           "WHERE da.deliveryStatus = :status AND da.deliveredAt >= :startAt AND da.deliveredAt < :endAt")
    List<DeliveryAssignment> findDeliveredWithStaffBetween(
            @Param("status") DeliveryStatus status,
            @Param("startAt") LocalDateTime startAt,
            @Param("endAt") LocalDateTime endAt
    );
}
