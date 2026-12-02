package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import vn.edu.iuh.tiemgiatsaykkkt.enums.SupportStatus;
import java.time.LocalDateTime;

// Yêu cầu hỗ trợ: khách tạo, nhân viên xử lý
@Getter
@Setter
@NoArgsConstructor
@Entity
public class SupportRequest {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String title;
    private String content;     // nội dung khách gửi
    @Column(columnDefinition = "TEXT")
    private String response;    // phản hồi của nhân viên
    @Column(columnDefinition = "TEXT")
    private String customerReply;   // khách nhắn thêm sau khi gửi, mỗi lần một dòng có giờ
    @Enumerated(EnumType.STRING) private SupportStatus status;
    private LocalDateTime createdAt;
    private LocalDateTime resolvedAt;
    @ManyToOne(fetch = FetchType.LAZY) private Customer customer;
    @ManyToOne(fetch = FetchType.LAZY) private Employee handledBy;   // null khi chưa xử lý
    @ManyToOne(fetch = FetchType.LAZY) private Order order;          // đơn liên quan, có thể null
}
