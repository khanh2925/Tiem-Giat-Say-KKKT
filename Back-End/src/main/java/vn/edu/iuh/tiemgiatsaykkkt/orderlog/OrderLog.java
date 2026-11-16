package vn.edu.iuh.tiemgiatsaykkkt.orderlog;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * Một dòng nhật ký của đơn hàng - lưu ở MongoDB (CSDL thứ 2), collection "order_logs".
 *
 * Vì sao để ở MongoDB:
 *  - Mỗi loại sự kiện có trường riêng (đổi trạng thái: từ/sang; giao hụt: lần thứ mấy, lý do; thu tiền: số tiền, phương thức...)
 *    -> để trong "data" dạng tự do, không phải tạo nhiều cột trống như bảng SQL.
 *  - Chỉ ghi thêm, không sửa, không join; đọc ra theo dòng thời gian của 1 đơn.
 *  - Trạng thái thật của đơn vẫn ở MariaDB; nhật ký chỉ để xem lại, nên không cần giao dịch chung 2 CSDL.
 */
@Getter
@Setter
@NoArgsConstructor
@Document("order_logs")
public class OrderLog {
    @Id private String id;                 // MongoDB tự sinh
    @Indexed private Long orderId;         // id đơn bên MariaDB (không có khóa ngoại sang MariaDB)
    private String type;                   // CREATED, STATUS, DETAIL, IMAGE, PAYMENT, ASSIGN, TRIP, PICKUP, DELIVER, FAIL, FEE
    private String message;                // câu tiếng Việt hiện trên dòng thời gian
    private Map<String, Object> data;      // trường riêng của từng loại sự kiện
    private Long actorId;                  // ai làm (null: hệ thống / khách chưa đăng nhập)
    private String actorName;
    private String actorRole;              // ADMIN, STAFF, SHIPPER, CUSTOMER
    private LocalDateTime at;
}
