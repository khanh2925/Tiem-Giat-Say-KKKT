package vn.edu.iuh.tiemgiatsaykkkt.tracking;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

/**
 * Một hành vi của khách trên web (user tracking, phần Thanh) - lưu ở MongoDB, collection "user_events".
 *
 * Vì sao để ở MongoDB (CSDL thứ 2): rất nhiều bản ghi nhỏ, chỉ ghi thêm, không sửa, không cần ràng buộc với đơn hàng;
 * chỉ dùng để đếm (aggregation) cho phần gợi ý "Hay dùng".
 *
 * Mục đích từng trường (cô hỏi "lưu để làm gì"):
 *  - eventType  : xem / thêm giỏ / đặt -> phân biệt mức quan tâm, cho điểm khác nhau khi xếp hạng.
 *  - serviceId, serviceName : hành vi rơi vào dịch vụ nào. Lưu kèm tên (không join như SQL) để đếm xong là có tên ngay.
 *  - customerId : khách đã đăng nhập là ai -> cá nhân hoá; null khi khách chưa đăng nhập.
 *  - sessionId  : gom hành vi của khách chưa đăng nhập (Front-End sinh 1 chuỗi ngẫu nhiên, lưu localStorage).
 *  - createdAt  : lúc nào -> "hot trend" chỉ đếm 7 ngày gần nhất, và chứng minh theo mùa.
 *  Không có updatedAt: sự kiện đã xảy ra thì không bao giờ sửa, lưu thêm là vô nghĩa.
 */
@Getter
@Setter
@NoArgsConstructor
@Document("user_events")
public class UserEvent {
    @Id private String id;            // MongoDB tự sinh ObjectId
    private EventType eventType;
    private Long serviceId;
    private String serviceName;
    private Long customerId;          // null nếu khách chưa đăng nhập
    private String sessionId;
    @Indexed private LocalDateTime createdAt;   // có chỉ mục vì luôn lọc theo 7 ngày gần nhất
}
