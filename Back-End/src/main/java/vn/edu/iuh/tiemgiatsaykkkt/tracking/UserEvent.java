package vn.edu.iuh.tiemgiatsaykkkt.tracking;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Customer;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Service;

import java.time.LocalDateTime;

/**
 * Một hành vi của khách trên web (user tracking, phần Thanh).
 *
 * Mục đích từng trường (cô hỏi "lưu để làm gì"):
 *  - eventType : xem / thêm giỏ / đặt -> phân biệt mức quan tâm, cho điểm khác nhau khi xếp hạng.
 *  - service   : hành vi rơi vào dịch vụ nào -> gợi ý là gợi ý theo dịch vụ.
 *  - customer  : khách đã đăng nhập là ai -> cá nhân hoá; null khi khách chưa đăng nhập.
 *  - sessionId : gom hành vi của khách chưa đăng nhập (Front-End sinh 1 chuỗi ngẫu nhiên, lưu localStorage).
 *  - createdAt : lúc nào -> "hot trend" chỉ đếm 7 ngày gần nhất, và chứng minh theo mùa.
 *  Không có updatedAt: sự kiện đã xảy ra thì không bao giờ sửa, lưu thêm là vô nghĩa.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
public class UserEvent {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    private EventType eventType;

    @ManyToOne private Service service;
    @ManyToOne private Customer customer;   // null nếu khách chưa đăng nhập
    private String sessionId;
    private LocalDateTime createdAt;
}
