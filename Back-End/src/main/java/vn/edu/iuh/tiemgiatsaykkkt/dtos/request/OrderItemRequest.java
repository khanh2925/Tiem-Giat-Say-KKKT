package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

// 1 dòng dịch vụ khách chọn trong đơn
public class OrderItemRequest {
    private Long serviceId;
    private double quantity;        // số kg hoặc số món
    private String itemCondition;   // tình trạng đồ lúc nhận (rách, ố...)

    public OrderItemRequest() {
    }

    public Long getServiceId() {
        return serviceId;
    }

    public void setServiceId(Long serviceId) {
        this.serviceId = serviceId;
    }

    public double getQuantity() {
        return quantity;
    }

    public void setQuantity(double quantity) {
        this.quantity = quantity;
    }

    public String getItemCondition() {
        return itemCondition;
    }

    public void setItemCondition(String itemCondition) {
        this.itemCondition = itemCondition;
    }
}
