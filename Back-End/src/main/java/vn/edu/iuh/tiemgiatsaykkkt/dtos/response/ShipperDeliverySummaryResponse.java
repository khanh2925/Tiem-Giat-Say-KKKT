package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

public class ShipperDeliverySummaryResponse {
    private Long shipperId;
    private String shipperName;
    private long pickedUpOrders;
    private long deliveredOrders;

    public Long getShipperId() { return shipperId; }
    public void setShipperId(Long shipperId) { this.shipperId = shipperId; }
    public String getShipperName() { return shipperName; }
    public void setShipperName(String shipperName) { this.shipperName = shipperName; }
    public long getPickedUpOrders() { return pickedUpOrders; }
    public void setPickedUpOrders(long pickedUpOrders) { this.pickedUpOrders = pickedUpOrders; }
    public long getDeliveredOrders() { return deliveredOrders; }
    public void setDeliveredOrders(long deliveredOrders) { this.deliveredOrders = deliveredOrders; }
}
