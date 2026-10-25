package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

public class AddressRequest {
    private String address;
    private Boolean isDefault;
    private Long deliveryAreaId;

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public Boolean getIsDefault() { return isDefault; }
    public void setIsDefault(Boolean isDefault) { this.isDefault = isDefault; }
    public Long getDeliveryAreaId() { return deliveryAreaId; }
    public void setDeliveryAreaId(Long deliveryAreaId) { this.deliveryAreaId = deliveryAreaId; }
}
