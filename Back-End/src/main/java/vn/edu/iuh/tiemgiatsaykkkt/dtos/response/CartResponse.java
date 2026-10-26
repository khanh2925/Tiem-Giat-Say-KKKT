package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import java.util.ArrayList;
import java.util.List;

public class CartResponse {
    private Long id;
    private Long customerId;
    private List<CartItemResponse> items = new ArrayList<>();
    private double total;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getCustomerId() { return customerId; }
    public void setCustomerId(Long customerId) { this.customerId = customerId; }
    public List<CartItemResponse> getItems() { return items; }
    public void setItems(List<CartItemResponse> items) { this.items = items; }
    public double getTotal() { return total; }
    public void setTotal(double total) { this.total = total; }
}
