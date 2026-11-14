package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

public class ReportSummaryResponse {
    private LocalDate from;
    private LocalDate to;
    private long totalOrders;
    private long completedOrders;
    private long totalCustomers;
    private long activeCustomers;
    private long servedCustomers;     // số khách (theo tài khoản hoặc SĐT) có đơn trong khoảng
    private double revenue;           // tổng tiền đã thu (thanh toán SUCCESS) theo ngày thu
    private long paidOrders;          // số lượt thu tiền thành công trong khoảng
    private Map<String, Long> ordersByStatus = new LinkedHashMap<>();
    private Map<String, Long> serviceOrders = new LinkedHashMap<>();   // tên dịch vụ -> số đơn có dùng
    private String mostUsedService;
    private long mostUsedServiceOrders;
    private List<ShipperDeliverySummaryResponse> shipperDeliverySummaries = new ArrayList<>();

    public LocalDate getFrom() { return from; }
    public void setFrom(LocalDate from) { this.from = from; }
    public LocalDate getTo() { return to; }
    public void setTo(LocalDate to) { this.to = to; }
    public long getTotalOrders() { return totalOrders; }
    public void setTotalOrders(long totalOrders) { this.totalOrders = totalOrders; }
    public long getCompletedOrders() { return completedOrders; }
    public void setCompletedOrders(long completedOrders) { this.completedOrders = completedOrders; }
    public long getTotalCustomers() { return totalCustomers; }
    public void setTotalCustomers(long totalCustomers) { this.totalCustomers = totalCustomers; }
    public long getActiveCustomers() { return activeCustomers; }
    public void setActiveCustomers(long activeCustomers) { this.activeCustomers = activeCustomers; }
    public long getServedCustomers() { return servedCustomers; }
    public void setServedCustomers(long servedCustomers) { this.servedCustomers = servedCustomers; }
    public long getPaidOrders() { return paidOrders; }
    public void setPaidOrders(long paidOrders) { this.paidOrders = paidOrders; }
    public double getRevenue() { return revenue; }
    public void setRevenue(double revenue) { this.revenue = revenue; }
    public Map<String, Long> getOrdersByStatus() { return ordersByStatus; }
    public void setOrdersByStatus(Map<String, Long> ordersByStatus) { this.ordersByStatus = ordersByStatus; }
    public Map<String, Long> getServiceOrders() { return serviceOrders; }
    public void setServiceOrders(Map<String, Long> serviceOrders) { this.serviceOrders = serviceOrders; }
    public String getMostUsedService() { return mostUsedService; }
    public void setMostUsedService(String mostUsedService) { this.mostUsedService = mostUsedService; }
    public long getMostUsedServiceOrders() { return mostUsedServiceOrders; }
    public void setMostUsedServiceOrders(long mostUsedServiceOrders) { this.mostUsedServiceOrders = mostUsedServiceOrders; }
    public List<ShipperDeliverySummaryResponse> getShipperDeliverySummaries() { return shipperDeliverySummaries; }
    public void setShipperDeliverySummaries(List<ShipperDeliverySummaryResponse> shipperDeliverySummaries) { this.shipperDeliverySummaries = shipperDeliverySummaries; }
}
