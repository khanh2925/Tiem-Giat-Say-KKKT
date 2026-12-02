package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import lombok.Getter;
import lombok.Setter;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Getter
@Setter
public class ReportSummaryResponse {
    private LocalDate from;
    private LocalDate to;
    private long totalOrders;
    private long completedOrders;
    private long totalCustomers;
    private long activeCustomers;
    private long servedCustomers;     // số khách (theo tài khoản hoặc SĐT) có đơn trong khoảng
    private double revenue;           // tổng doanh thu từ các đơn đã hoàn tất (COMPLETED) trong khoảng
    private long paidOrders;          // số đơn đã hoàn tất tính vào doanh thu trong khoảng
    private Map<String, Long> ordersByStatus = new LinkedHashMap<>();
    private Map<String, Long> serviceOrders = new LinkedHashMap<>();   // tên dịch vụ -> số đơn có dùng
    private String mostUsedService;
    private long mostUsedServiceOrders;
    private List<ShipperDeliverySummaryResponse> shipperDeliverySummaries = new ArrayList<>();
}
