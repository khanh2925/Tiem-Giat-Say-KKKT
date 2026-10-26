package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

public class CartItemRequest {
    private Long serviceId;
    private double quantity;

    public Long getServiceId() { return serviceId; }
    public void setServiceId(Long serviceId) { this.serviceId = serviceId; }
    public double getQuantity() { return quantity; }
    public void setQuantity(double quantity) { this.quantity = quantity; }
}
