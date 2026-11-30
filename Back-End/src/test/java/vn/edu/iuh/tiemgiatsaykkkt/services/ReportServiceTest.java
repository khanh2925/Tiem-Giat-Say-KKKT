package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ReportSummaryResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliveryAssignment;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Employee;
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
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReportServiceTest {
    @Mock private OrderRepository orderRepository;
    @Mock private CustomerRepository customerRepository;
    @Mock private PaymentRepository paymentRepository;
    @Mock private DeliveryAssignmentRepository deliveryAssignmentRepository;
    @InjectMocks private ReportService reportService;

    @Test
    void summaryUsesSuccessfulPaymentsAndCountsOrdersPerService() {
        vn.edu.iuh.tiemgiatsaykkkt.entities.Service laundryService =
                new vn.edu.iuh.tiemgiatsaykkkt.entities.Service();
        laundryService.setName("Giặt sấy");

        Order included = order(OrderStatus.COMPLETED, LocalDateTime.of(2026, 10, 10, 9, 0));
        included.setOrderDetails(List.of(detail(laundryService, 2.5)));
        Order notReceived = order(OrderStatus.PENDING, null);
        notReceived.setOrderDetails(List.of(detail(laundryService, 100)));
        Order cancelled = order(OrderStatus.CANCELLED, LocalDateTime.of(2026, 10, 12, 9, 0));
        cancelled.setOrderDetails(List.of(detail(laundryService, 50)));
        when(orderRepository.findAllForReport()).thenReturn(List.of(included, notReceived, cancelled));

        when(customerRepository.count()).thenReturn(2L);
        when(customerRepository.countByActiveTrue()).thenReturn(1L);

        when(paymentRepository.findByStatusAndPaymentDateGreaterThanEqualAndPaymentDateLessThan(
                eq(PaymentStatus.SUCCESS), any(), any()))
                .thenReturn(List.of(payment(120_000, PaymentStatus.SUCCESS, LocalDateTime.of(2026, 10, 15, 10, 0))));

        Employee shipper = new Employee();
        shipper.setId(4L);
        shipper.setName("Anh Ship");
        when(deliveryAssignmentRepository.findDeliveredWithStaffBetween(
                eq(DeliveryStatus.DELIVERED), any(), any()))
                .thenReturn(List.of(
                        assignment(shipper, "PICKUP", DeliveryStatus.DELIVERED, LocalDateTime.of(2026, 10, 11, 8, 0)),
                        assignment(shipper, "RETURN", DeliveryStatus.DELIVERED, LocalDateTime.of(2026, 10, 13, 17, 0))));

        ReportSummaryResponse result = reportService.summary(
                LocalDate.of(2026, 10, 1), LocalDate.of(2026, 10, 31));

        assertEquals(2, result.getTotalOrders());
        assertEquals(1, result.getCompletedOrders());
        assertEquals(1, result.getActiveCustomers());
        assertEquals(120_000, result.getRevenue());
        assertEquals(1L, result.getServiceOrders().get("Giặt sấy"));
        assertEquals(1, result.getPaidOrders());
        assertEquals("Giặt sấy", result.getMostUsedService());
        assertFalse(result.getOrdersByStatus().containsKey(OrderStatus.PENDING.name()));
        assertEquals(1, result.getShipperDeliverySummaries().getFirst().getPickedUpOrders());
        assertEquals(1, result.getShipperDeliverySummaries().getFirst().getDeliveredOrders());
    }

    @Test
    void summaryIncludesBothBoundaryDatesAndUsesPaymentDateIndependentlyOfOrderDate() {
        LocalDateTime first = LocalDateTime.of(2026, 10, 1, 0, 0);
        LocalDateTime nextMonth = LocalDateTime.of(2026, 11, 1, 0, 0);
        Order oldOrder = order(OrderStatus.COMPLETED, first.minusDays(1));
        Order unpaidOrder = order(OrderStatus.PENDING_PAYMENT, first);
        unpaidOrder.setTotalPrice(9_000_000.0);
        when(orderRepository.findAllForReport()).thenReturn(List.of(oldOrder, unpaidOrder,
                order(OrderStatus.COMPLETED, nextMonth.minusNanos(1)),
                order(OrderStatus.PENDING, nextMonth), order(OrderStatus.PENDING, null)));

        Payment latePayment = payment(100_000, PaymentStatus.SUCCESS, first);
        latePayment.setOrder(oldOrder);
        when(paymentRepository.findByStatusAndPaymentDateGreaterThanEqualAndPaymentDateLessThan(
                eq(PaymentStatus.SUCCESS), eq(first), eq(nextMonth)))
                .thenReturn(List.of(latePayment, payment(20_000, PaymentStatus.SUCCESS, nextMonth.minusNanos(1))));

        ReportSummaryResponse result = reportService.summary(first.toLocalDate(),
                nextMonth.minusDays(1).toLocalDate());

        assertEquals(2, result.getTotalOrders());
        assertEquals(1, result.getCompletedOrders());
        assertEquals(120_000, result.getRevenue());
    }

    @Test
    void mostUsedServiceCountsOrdersInsteadOfMixingKgAndPieces() {
        var popular = new vn.edu.iuh.tiemgiatsaykkkt.entities.Service();
        popular.setName("Giặt thường");
        var pieces = new vn.edu.iuh.tiemgiatsaykkkt.entities.Service();
        pieces.setName("Giặt áo sơ mi");
        Order first = order(OrderStatus.COMPLETED, LocalDateTime.of(2026, 10, 10, 9, 0));
        first.setOrderDetails(List.of(detail(popular, 3)));
        Order second = order(OrderStatus.COMPLETED, LocalDateTime.of(2026, 10, 11, 9, 0));
        second.setOrderDetails(List.of(detail(popular, 2), detail(pieces, 50), detail(pieces, 10)));
        when(orderRepository.findAllForReport()).thenReturn(List.of(first, second));

        ReportSummaryResponse result = reportService.summary(
                LocalDate.of(2026, 10, 1), LocalDate.of(2026, 10, 31));

        assertEquals("Giặt thường", result.getMostUsedService());
        assertEquals(2, result.getMostUsedServiceOrders());
        assertEquals(1L, result.getServiceOrders().get("Giặt áo sơ mi"));
        assertEquals(0, result.getRevenue());
    }

    @Test
    void createdAtFixesPendingOrdersInCreationPeriodAndCountsCancelledConsistently() {
        LocalDate oct10 = LocalDate.of(2026, 10, 10);
        LocalDate today = LocalDate.of(2026, 11, 30);

        Order pendingOct = new Order();
        pendingOct.setStatus(OrderStatus.PENDING);
        pendingOct.setCreatedAt(oct10.atTime(9, 0));

        Order cancelledOct = new Order();
        cancelledOct.setStatus(OrderStatus.CANCELLED);
        cancelledOct.setCreatedAt(oct10.atTime(11, 0));

        when(orderRepository.findAllForReport()).thenReturn(List.of(pendingOct, cancelledOct));

        ReportSummaryResponse octReport = reportService.summary(oct10, oct10);
        assertEquals(2, octReport.getTotalOrders());
        assertEquals(1L, octReport.getOrdersByStatus().get(OrderStatus.PENDING.name()));
        assertEquals(1L, octReport.getOrdersByStatus().get(OrderStatus.CANCELLED.name()));

        // Đơn PENDING tạo tháng 10 không bị trôi sang ngày hôm nay
        ReportSummaryResponse todayReport = reportService.summary(today, today);
        assertEquals(0, todayReport.getTotalOrders());
    }

    @Test
    void shipperSummaryIgnoresNullStaffAndCountsPickupAndReturn() {
        Employee shipper = new Employee();
        shipper.setId(4L);
        shipper.setName("Anh Ship");
        LocalDateTime first = LocalDateTime.of(2026, 10, 1, 0, 0);
        when(deliveryAssignmentRepository.findDeliveredWithStaffBetween(
                eq(DeliveryStatus.DELIVERED), any(), any()))
                .thenReturn(List.of(
                        assignment(shipper, "PICKUP", DeliveryStatus.DELIVERED, first),
                        assignment(shipper, "RETURN", DeliveryStatus.DELIVERED, first.plusDays(1)),
                        assignment(null, "PICKUP", DeliveryStatus.DELIVERED, first)));

        ReportSummaryResponse result = reportService.summary(
                LocalDate.of(2026, 10, 1), LocalDate.of(2026, 10, 31));

        assertEquals(1, result.getShipperDeliverySummaries().size());
        assertEquals(4L, result.getShipperDeliverySummaries().getFirst().getShipperId());
        assertEquals(1, result.getShipperDeliverySummaries().getFirst().getPickedUpOrders());
        assertEquals(1, result.getShipperDeliverySummaries().getFirst().getDeliveredOrders());
    }

    @Test
    void summaryRejectsReversedDateRange() {
        assertThrows(IllegalArgumentException.class, () -> reportService.summary(
                LocalDate.of(2026, 10, 31), LocalDate.of(2026, 10, 1)));
    }

    private Order order(OrderStatus status, LocalDateTime receivedDate) {
        Order order = new Order();
        order.setStatus(status);
        order.setReceivedDate(receivedDate);
        return order;
    }

    private OrderDetail detail(vn.edu.iuh.tiemgiatsaykkkt.entities.Service service, double quantity) {
        OrderDetail detail = new OrderDetail();
        detail.setService(service);
        detail.setQuantity(quantity);
        return detail;
    }

    private Payment payment(double amount, PaymentStatus status, LocalDateTime paymentDate) {
        Payment payment = new Payment();
        payment.setAmount(amount);
        payment.setStatus(status);
        payment.setPaymentDate(paymentDate);
        return payment;
    }

    private DeliveryAssignment assignment(Employee shipper, String type, DeliveryStatus status,
                                          LocalDateTime deliveredAt) {
        DeliveryAssignment assignment = new DeliveryAssignment();
        assignment.setDeliveryStaff(shipper);
        assignment.setAssignmentType(type);
        assignment.setDeliveryStatus(status);
        assignment.setDeliveredAt(deliveredAt);
        return assignment;
    }
}
