package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

public class PickupConfirmRequest {
    private Integer bagCount;
    private String imgUrl;
    private String note;

    public PickupConfirmRequest() {
    }

    public PickupConfirmRequest(Integer bagCount, String imgUrl, String note) {
        this.bagCount = bagCount;
        this.imgUrl = imgUrl;
        this.note = note;
    }

    public Integer getBagCount() {
        return bagCount;
    }

    public void setBagCount(Integer bagCount) {
        this.bagCount = bagCount;
    }

    public String getImgUrl() {
        return imgUrl;
    }

    public void setImgUrl(String imgUrl) {
        this.imgUrl = imgUrl;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }
}
