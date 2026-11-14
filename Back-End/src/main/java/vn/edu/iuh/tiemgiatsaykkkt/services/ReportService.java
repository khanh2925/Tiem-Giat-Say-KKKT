package vn.edu.iuh.tiemgiatsaykkkt.services;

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
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PaymentRepository;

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
public class ReportService {
    private final OrderRepository orderRepository;
    private final CustomerRepository customerRepository;
    private final PaymentRepository paymentRepository;
    private final DeliveryAssignmentRepository deliveryAssignmentRepository;

    public ReportService(OrderRepository orderRepository,
                         CustomerRepository customerRepository,
                         PaymentRepository paymentRepository,
                         DeliveryAssignmentRepository deliveryAssignmentRepository) {
        this.orderRepository = orderRepository;
        this.customerRepository = customerRepository;
        this.paymentRepository = paymentRepository;
        this.deliveryAssignmentRepository = deliveryAssignmentRepository;
    }

    @Transactional(readOnly = true)
    public ReportSummaryResponse summary(LocalDate from, LocalDate to) {
        LocalDate start = from == null ? LocalDate.now().withDayOfMonth(1) : from;
        LocalDate end = to == null ? LocalDate.now() : to;
        if (end.isBefore(start)) {
            throw new IllegalArgumentException("Ngày kết thúc phải sau hoặc bằng ngày bắt đầu");
        }
        LocalDateTime startAt = start.atStartOfDay();
        LocalDateTime endAt = end.plusDays(1).atStartOfDay();

        // Đơn thuộc khoảng theo mốc ngày của đơn (xem orderDate)
        List<Order> orders = orderRepository.findAll().stream()
                .filter(order -> isWithin(orderDate(order), startAt, endAt))
                .toList();

        ReportSummaryResponse response = new ReportSummaryResponse();
        response.setFrom(start);
        response.setTo(end);
        response.setTotalOrders(orders.size());
        response.setCompletedOrders(orders.stream()
                .filter(order -> order.getStatus() == OrderStatus.COMPLETED)
                .count());
        response.setTotalCustomers(customerRepository.count());
        response.setActiveCustomers(customerRepository.findAll().stream()
                .filter(customer -> Boolean.TRUE.equals(customer.getActive()))
                .count());

        // Doanh thu: chỉ tiền đã thu (SUCCESS), tính theo ngày thu tiền
        List<Payment> paid = paymentRepository.findAll().stream()
                .filter(payment -> payment.getStatus() == PaymentStatus.SUCCESS)
                .filter(payment -> isWithin(payment.getPaymentDate(), startAt, endAt))
                .toList();
        response.setRevenue(paid.stream().mapToDouble(Payment::getAmount).sum());
        response.setPaidOrders(paid.size());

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

    // Mốc ngày của đơn (Order chưa có cột ngày tạo): ngày nhận đồ -> ngày thu tiền -> ngày trả
    // -> ngày hẹn lấy/giao sớm nhất; đơn chưa có mốc nào là đơn mới đang chờ, tính vào hôm nay
    // (đơn huỷ không có mốc nào thì bỏ qua)
    private LocalDateTime orderDate(Order order) {
        if (order.getReceivedDate() != null) return order.getReceivedDate();
        Payment payment = order.getPayment();
        if (payment != null && payment.getStatus() == PaymentStatus.SUCCESS && payment.getPaymentDate() != null)
            return payment.getPaymentDate();
        if (order.getReturnedDate() != null) return order.getReturnedDate();
        return (order.getDeliveryAssignments() == null ? List.<DeliveryAssignment>of() : order.getDeliveryAssignments()).stream()
                .map(DeliveryAssignment::getExpectedDeliveryDate)
                .filter(Objects::nonNull)
                .min(Comparator.naturalOrder())
                .map(LocalDate::atStartOfDay)
                .orElse(order.getStatus() == OrderStatus.CANCELLED ? null : LocalDateTime.now());
    }

    private List<ShipperDeliverySummaryResponse> summarizeShipperDeliveries(
            LocalDateTime startAt, LocalDateTime endAt) {
        Map<Long, ShipperDeliverySummaryResponse> summaries = new LinkedHashMap<>();
        for (DeliveryAssignment assignment : deliveryAssignmentRepository.findAll()) {
            if (assignment.getDeliveryStatus() != DeliveryStatus.DELIVERED
                    || !isWithin(assignment.getDeliveredAt(), startAt, endAt)
                    || assignment.getDeliveryStaff() == null) {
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

    private boolean isWithin(LocalDateTime value, LocalDateTime startAt, LocalDateTime endAt) {
        return value != null && !value.isBefore(startAt) && value.isBefore(endAt);
    }
}
