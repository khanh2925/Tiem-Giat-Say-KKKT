package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

// Dịch vụ trả cho Front-End (phần Khôi). Không trả entity để khỏi kéo theo category lặp.
public class ServiceResponse {
    private Long id;
    private String name;
    private String description;
    private double price;
    private String unit;
    private Boolean isActive;
    private Long categoryId;
    private String categoryName;
    private String imageUrl;

    public ServiceResponse() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public double getPrice() { return price; }
    public void setPrice(double price) { this.price = price; }
    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }
    public Boolean getIsActive() { return isActive; }
    public void setIsActive(Boolean isActive) { this.isActive = isActive; }
    public Long getCategoryId() { return categoryId; }
    public void setCategoryId(Long categoryId) { this.categoryId = categoryId; }
    public String getCategoryName() { return categoryName; }
    public void setCategoryName(String categoryName) { this.categoryName = categoryName; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
}
