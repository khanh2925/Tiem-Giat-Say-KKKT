package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;

public class ReportSummaryResponse {
    private LocalDate from;
    private LocalDate to;
    private long totalOrders;
    private long completedOrders;
    private long totalCustomers;
    private long activeCustomers;
    private double revenue;
    private Map<String, Long> ordersByStatus = new LinkedHashMap<>();
    private Map<String, Double> revenueByService = new LinkedHashMap<>();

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
    public double getRevenue() { return revenue; }
    public void setRevenue(double revenue) { this.revenue = revenue; }
    public Map<String, Long> getOrdersByStatus() { return ordersByStatus; }
    public void setOrdersByStatus(Map<String, Long> ordersByStatus) { this.ordersByStatus = ordersByStatus; }
    public Map<String, Double> getRevenueByService() { return revenueByService; }
    public void setRevenueByService(Map<String, Double> revenueByService) { this.revenueByService = revenueByService; }
}
