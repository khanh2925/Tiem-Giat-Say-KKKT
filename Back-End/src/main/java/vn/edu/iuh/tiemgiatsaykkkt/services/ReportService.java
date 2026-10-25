package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ReportSummaryResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.entities.OrderDetail;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.CustomerRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.OrderRepository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class ReportService {
    private final OrderRepository orderRepository;
    private final CustomerRepository customerRepository;

    public ReportService(OrderRepository orderRepository, CustomerRepository customerRepository) {
        this.orderRepository = orderRepository; this.customerRepository = customerRepository;
    }

    @Transactional(readOnly = true)
    public ReportSummaryResponse summary(LocalDate from, LocalDate to) {
        LocalDate start = from == null ? LocalDate.now().withDayOfMonth(1) : from;
        LocalDate end = to == null ? LocalDate.now() : to;
        if (end.isBefore(start)) throw new IllegalArgumentException("to phải lớn hơn hoặc bằng from");
        LocalDateTime startAt = start.atStartOfDay(), endAt = end.plusDays(1).atStartOfDay();
        List<Order> orders = orderRepository.findAll().stream().filter(o -> o.getReceivedDate() == null ||
                (!o.getReceivedDate().isBefore(startAt) && o.getReceivedDate().isBefore(endAt))).toList();
        ReportSummaryResponse response = new ReportSummaryResponse(); response.setFrom(start); response.setTo(end);
        response.setTotalOrders(orders.size()); response.setCompletedOrders(orders.stream().filter(o -> o.getStatus() == OrderStatus.COMPLETED).count());
        response.setTotalCustomers(customerRepository.count()); response.setActiveCustomers(customerRepository.findAll().stream().filter(c -> Boolean.TRUE.equals(c.getActive())).count());
        for (Order order : orders) {
            if (order.getStatus() != OrderStatus.CANCELLED) response.setRevenue(response.getRevenue() + (order.getTotalPrice() == null ? 0 : order.getTotalPrice()));
            String status = order.getStatus() == null ? "UNKNOWN" : order.getStatus().name();
            response.getOrdersByStatus().merge(status, 1L, Long::sum);
            for (OrderDetail detail : order.getOrderDetails() == null ? List.<OrderDetail>of() : order.getOrderDetails()) {
                response.getRevenueByService().merge(detail.getService().getName(), detail.getQuantity() * detail.getUnitPrice(), Double::sum);
            }
        }
        return response;
    }
}
