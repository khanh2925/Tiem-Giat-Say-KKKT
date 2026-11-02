package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import java.util.ArrayList;
import java.util.List;

// Kết quả gợi ý (phần Thanh): top dịch vụ 7 ngày (SQL đếm) + lịch sử khách + câu gợi ý do AI viết
public class RecommendationResponse {

    public static class TrendItem {
        private Long serviceId;
        private String serviceName;
        private long views;
        private long addToCarts;
        private long orders;
        private long score;   // views*1 + addToCarts*3 + orders*5

        public Long getServiceId() { return serviceId; }
        public void setServiceId(Long serviceId) { this.serviceId = serviceId; }
        public String getServiceName() { return serviceName; }
        public void setServiceName(String serviceName) { this.serviceName = serviceName; }
        public long getViews() { return views; }
        public void setViews(long views) { this.views = views; }
        public long getAddToCarts() { return addToCarts; }
        public void setAddToCarts(long addToCarts) { this.addToCarts = addToCarts; }
        public long getOrders() { return orders; }
        public void setOrders(long orders) { this.orders = orders; }
        public long getScore() { return score; }
        public void setScore(long score) { this.score = score; }
    }

    private List<TrendItem> trending = new ArrayList<>();
    private List<String> customerHistory = new ArrayList<>();
    private String message;

    public List<TrendItem> getTrending() { return trending; }
    public void setTrending(List<TrendItem> trending) { this.trending = trending; }
    public List<String> getCustomerHistory() { return customerHistory; }
    public void setCustomerHistory(List<String> customerHistory) { this.customerHistory = customerHistory; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
}
