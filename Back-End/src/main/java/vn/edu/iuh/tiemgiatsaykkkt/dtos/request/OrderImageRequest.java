package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;

public class OrderImageRequest {
    private String imgUrl;
    private String note;

    public OrderImageRequest() {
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
