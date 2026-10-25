package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

public class AddressResponse {
    private Long id;
    private String address;
    private Boolean isDefault;
    private Long deliveryAreaId;
    private String deliveryAreaName;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public Boolean getIsDefault() { return isDefault; }
    public void setIsDefault(Boolean isDefault) { this.isDefault = isDefault; }
    public Long getDeliveryAreaId() { return deliveryAreaId; }
    public void setDeliveryAreaId(Long deliveryAreaId) { this.deliveryAreaId = deliveryAreaId; }
    public String getDeliveryAreaName() { return deliveryAreaName; }
    public void setDeliveryAreaName(String deliveryAreaName) { this.deliveryAreaName = deliveryAreaName; }
}
