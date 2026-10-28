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
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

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
            throw new IllegalArgumentException("to phải lớn hơn hoặc bằng from");
        }

        LocalDateTime startAt = start.atStartOfDay();
        LocalDateTime endAt = end.plusDays(1).atStartOfDay();
        List<Order> orders = orderRepository.findAll().stream()
                .filter(order -> isWithin(order.getReceivedDate(), startAt, endAt))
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

        response.setRevenue(paymentRepository.findAll().stream()
                .filter(payment -> payment.getStatus() == PaymentStatus.SUCCESS)
                .filter(payment -> isWithin(payment.getPaymentDate(), startAt, endAt))
                .mapToDouble(Payment::getAmount)
                .sum());

        for (Order order : orders) {
            String status = order.getStatus() == null ? "UNKNOWN" : order.getStatus().name();
            response.getOrdersByStatus().merge(status, 1L, Long::sum);
            if (order.getStatus() == OrderStatus.CANCELLED) continue;

            for (OrderDetail detail : order.getOrderDetails() == null
                    ? List.<OrderDetail>of()
                    : order.getOrderDetails()) {
                if (detail.getService() != null) {
                    response.getServiceQuantities().merge(
                            detail.getService().getName(), detail.getQuantity(), Double::sum);
                }
            }
        }

        response.getServiceQuantities().entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .ifPresent(entry -> {
                    response.setMostUsedService(entry.getKey());
                    response.setMostUsedServiceQuantity(entry.getValue());
                });

        response.setShipperDeliverySummaries(summarizeShipperDeliveries(startAt, endAt));
        return response;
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
