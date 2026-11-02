package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

// Kết quả tìm dịch vụ theo nghĩa (phần Khôi). score: 1.0 là giống hệt, càng nhỏ càng xa nghĩa
public class ServiceSearchResponse {
    private Long serviceId;
    private String name;
    private String category;
    private double price;
    private String unit;
    private double score;

    public ServiceSearchResponse() {
    }

    public Long getServiceId() { return serviceId; }
    public void setServiceId(Long serviceId) { this.serviceId = serviceId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public double getPrice() { return price; }
    public void setPrice(double price) { this.price = price; }
    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }
    public double getScore() { return score; }
    public void setScore(double score) { this.score = score; }
}
