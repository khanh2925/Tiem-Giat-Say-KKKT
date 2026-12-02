package vn.edu.iuh.tiemgiatsaykkkt.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ReportSummaryResponse;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ShipperDeliverySummaryResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliveryAssignment;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.entities.OrderDetail;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Payment;
import vn.edu.iuh.tiemgiatsaykkkt.enums.DeliveryStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.PaymentStatus;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.CustomerRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.DeliveryAssignmentRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.OrderRepository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class ReportService {
    private final OrderRepository orderRepository;
    private final CustomerRepository customerRepository;
    private final DeliveryAssignmentRepository deliveryAssignmentRepository;

    @Transactional(readOnly = true)
    public ReportSummaryResponse summary(LocalDate from, LocalDate to) {
        LocalDate start = from == null ? LocalDate.now().withDayOfMonth(1) : from;
        LocalDate end = to == null ? LocalDate.now() : to;
        if (end.isBefore(start)) {
            throw new IllegalArgumentException("Ngày kết thúc phải sau hoặc bằng ngày bắt đầu");
        }
        LocalDateTime startAt = start.atStartOfDay();
        LocalDateTime endAt = end.plusDays(1).atStartOfDay();

        // Đơn thuộc khoảng theo mốc ngày tạo cố định của đơn (fallback cho dữ liệu cũ chưa có createdAt)
        List<Order> orders = orderRepository.findAllForReport().stream()
                .filter(order -> isWithin(orderDate(order), startAt, endAt))
                .toList();

        ReportSummaryResponse response = new ReportSummaryResponse();
        response.setFrom(start);
        response.setTo(end);
        response.setTotalOrders(orders.size());
        List<Order> completed = orders.stream()
                .filter(order -> order.getStatus() == OrderStatus.COMPLETED)
                .toList();
        response.setCompletedOrders(completed.size());
        response.setTotalCustomers(customerRepository.count());
        response.setActiveCustomers(customerRepository.countByActiveTrue());

        // Doanh thu: chỉ tính tiền từ các đơn đã hoàn tất (COMPLETED) trong khoảng ngày;
        // các đơn ở trạng thái khác chỉ thống kê số lượng và phân bổ theo trạng thái
        response.setRevenue(completed.stream()
                .mapToDouble(this::completedOrderRevenue)
                .sum());
        response.setPaidOrders(completed.size());

        Set<String> customers = new HashSet<>();
        for (Order order : orders) {
            String status = order.getStatus() == null ? "UNKNOWN" : order.getStatus().name();
            response.getOrdersByStatus().merge(status, 1L, Long::sum);
            if (order.getStatus() == OrderStatus.CANCELLED) continue;

            // Khách có đơn: theo tài khoản, khách vãng lai theo SĐT
            if (order.getCustomer() != null) customers.add("id" + order.getCustomer().getId());
            else if (order.getCustomerPhone() != null) customers.add(order.getCustomerPhone());

            // Dịch vụ dùng nhiều: đếm số đơn có dùng (không cộng lẫn kg với số cái)
            List<OrderDetail> details = order.getOrderDetails() == null ? List.of() : order.getOrderDetails();
            details.stream()
                    .filter(detail -> detail.getService() != null)
                    .map(detail -> detail.getService().getName())
                    .distinct()
                    .forEach(name -> response.getServiceOrders().merge(name, 1L, Long::sum));
        }
        response.setServedCustomers(customers.size());

        response.getServiceOrders().entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .ifPresent(entry -> {
                    response.setMostUsedService(entry.getKey());
                    response.setMostUsedServiceOrders(entry.getValue());
                });

        response.setShipperDeliverySummaries(summarizeShipperDeliveries(startAt, endAt));
        return response;
    }

    // Ưu tiên ngày tạo cố định createdAt (tránh đơn PENDING trôi sang hôm nay và đếm CANCELLED nhất quán);
    // chỉ fallback sang các mốc cũ cho dữ liệu mẫu chưa có createdAt
    private LocalDateTime orderDate(Order order) {
        if (order.getCreatedAt() != null) return order.getCreatedAt();
        if (order.getReceivedDate() != null) return order.getReceivedDate();
        Payment payment = order.getPayment();
        if (payment != null && payment.getStatus() == PaymentStatus.SUCCESS && payment.getPaymentDate() != null)
            return payment.getPaymentDate();
        if (order.getReturnedDate() != null) return order.getReturnedDate();
        if (order.getPickupDate() != null) return order.getPickupDate().atStartOfDay();
        return (order.getDeliveryAssignments() == null ? List.<DeliveryAssignment>of() : order.getDeliveryAssignments()).stream()
                .map(DeliveryAssignment::getExpectedDeliveryDate)
                .filter(Objects::nonNull)
                .min(Comparator.naturalOrder())
                .map(LocalDate::atStartOfDay)
                .orElse(null);
    }

    private List<ShipperDeliverySummaryResponse> summarizeShipperDeliveries(
            LocalDateTime startAt, LocalDateTime endAt) {
        Map<Long, ShipperDeliverySummaryResponse> summaries = new LinkedHashMap<>();
        List<DeliveryAssignment> delivered = deliveryAssignmentRepository.findDeliveredWithStaffBetween(
                DeliveryStatus.DELIVERED, startAt, endAt);
        for (DeliveryAssignment assignment : delivered) {
            if (assignment.getDeliveryStaff() == null) {
                continue;
            }

            Long shipperId = assignment.getDeliveryStaff().getId();
            ShipperDeliverySummaryResponse summary = summaries.computeIfAbsent(shipperId, id -> {
                ShipperDeliverySummaryResponse item = new ShipperDeliverySummaryResponse();
                item.setShipperId(id);
                item.setShipperName(assignment.getDeliveryStaff().getName());
                return item;
            });

            if ("PICKUP".equalsIgnoreCase(assignment.getAssignmentType())) {
                summary.setPickedUpOrders(summary.getPickedUpOrders() + 1);
            } else if ("RETURN".equalsIgnoreCase(assignment.getAssignmentType())) {
                summary.setDeliveredOrders(summary.getDeliveredOrders() + 1);
            }
        }
        return List.copyOf(summaries.values());
    }

    private double completedOrderRevenue(Order order) {
        Payment payment = order.getPayment();
        if (payment != null && payment.getStatus() == PaymentStatus.SUCCESS) {
            return payment.getAmount();
        }
        return order.getTotalPrice() != null ? order.getTotalPrice() : 0.0;
    }

    private boolean isWithin(LocalDateTime value, LocalDateTime startAt, LocalDateTime endAt) {
        return value != null && !value.isBefore(startAt) && value.isBefore(endAt);
    }
}
