package vn.edu.iuh.tiemgiatsaykkkt.ai.tools;

import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.stereotype.Component;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliveryArea;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Promotion;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.DeliveryAreaRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PromotionRepository;

import java.time.LocalDate;
import java.util.List;

/**
 * Tool về giao nhận và khuyến mãi cho chatbot (phần Kha).
 * Số liệu lấy thẳng từ bảng delivery_area và promotion, bot không tự đoán phí hay mã.
 */
@Component
public class DeliveryTools {

    private final DeliveryAreaRepository deliveryAreaRepository;
    private final PromotionRepository promotionRepository;

    public DeliveryTools(DeliveryAreaRepository deliveryAreaRepository, PromotionRepository promotionRepository) {
        this.deliveryAreaRepository = deliveryAreaRepository;
        this.promotionRepository = promotionRepository;
    }

    @Tool(description = "Tra phí giao nhận theo phường. Trả về phí mỗi lượt (lấy đồ 1 lượt, giao đồ 1 lượt) của phường khách hỏi, hoặc danh sách các phường tiệm có giao nếu không tìm thấy.")
    public String phiShip(@ToolParam(description = "Tên phường hoặc khu vực khách hỏi, ví dụ 'Phường 3' hoặc 'Gò Vấp'") String tenPhuong) {
        List<DeliveryArea> areas = deliveryAreaRepository.findAll();
        String q = chuan(tenPhuong);
        StringBuilder all = new StringBuilder();

        for (DeliveryArea a : areas) {
            if (a.getIsActive() == null || !a.getIsActive()) {
                continue;
            }
            all.append("- ").append(a.getName()).append(": ").append(String.format("%,.0f", a.getFeePerTurn())).append(" đ/lượt\n");
            if (chuan(a.getName()).contains(q) || q.contains(chuan(a.getName()))) {
                return "Khu vực " + a.getName() + ": phí " + String.format("%,.0f", a.getFeePerTurn())
                        + " đ mỗi lượt. Tiệm tới lấy 1 lượt, giao về 1 lượt, tổng 2 lượt là "
                        + String.format("%,.0f", a.getFeePerTurn() * 2) + " đ.";
            }
        }
        return "Tiệm chưa giao nhận ở '" + tenPhuong + "'. Các khu vực đang giao:\n" + all
                + "Ngoài các khu vực này khách vui lòng tự mang đồ tới quầy.";
    }

    @Tool(description = "Liệt kê các chương trình khuyến mãi đang chạy hôm nay (tên, điều kiện số kg, phần trăm giảm, ngày kết thúc).")
    public String maKhuyenMai() {
        LocalDate today = LocalDate.now();
        List<Promotion> promotions = promotionRepository.findAll();
        StringBuilder sb = new StringBuilder();
        for (Promotion p : promotions) {
            boolean active = p.getActive() != null && p.getActive();
            boolean inDate = (p.getStartDate() == null || !today.isBefore(p.getStartDate()))
                    && (p.getEndDate() == null || !today.isAfter(p.getEndDate()));
            if (active && inDate) {
                sb.append("- ").append(p.getName())
                  .append(": giảm ").append(p.getDiscount()).append("%")
                  .append(p.getKg() != null ? " cho đơn từ " + p.getKg() + " kg" : "")
                  .append(", đến hết ").append(p.getEndDate()).append("\n");
            }
        }
        if (sb.length() == 0) {
            return "Hôm nay tiệm không có khuyến mãi nào đang chạy.";
        }
        return "Khuyến mãi đang chạy:\n" + sb;
    }

    // bỏ dấu, chữ thường để so tên phường cho dễ ("phường 3" ~ "Phường 3, Gò Vấp")
    private String chuan(String s) {
        if (s == null) return "";
        String t = java.text.Normalizer.normalize(s, java.text.Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").replace("đ", "d").replace("Đ", "D").toLowerCase().trim();
        return t.replace("phuong ", "p").replace("p. ", "p").replace("p.", "p");
    }
}
