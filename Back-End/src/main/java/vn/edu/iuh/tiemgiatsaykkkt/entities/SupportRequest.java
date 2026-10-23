package vn.edu.iuh.tiemgiatsaykkkt.entities;

import jakarta.persistence.*;
import vn.edu.iuh.tiemgiatsaykkkt.enums.SupportStatus;
import java.time.LocalDateTime;

// Yêu cầu hỗ trợ: khách tạo, nhân viên xử lý
@Entity
public class SupportRequest {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String title;
    private String content;     // nội dung khách gửi
    private String response;    // phản hồi của nhân viên
    @Enumerated(EnumType.STRING) private SupportStatus status;
    private LocalDateTime createdAt;
    private LocalDateTime resolvedAt;
    @ManyToOne private Customer customer;
    @ManyToOne private Employee handledBy;   // null khi chưa xử lý
    @ManyToOne private Order order;          // đơn liên quan, có thể null

    public SupportRequest() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }

    public String getResponse() {
        return response;
    }

    public void setResponse(String response) {
        this.response = response;
    }

    public SupportStatus getStatus() {
        return status;
    }

    public void setStatus(SupportStatus status) {
        this.status = status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getResolvedAt() {
        return resolvedAt;
    }

    public void setResolvedAt(LocalDateTime resolvedAt) {
        this.resolvedAt = resolvedAt;
    }

    public Customer getCustomer() {
        return customer;
    }

    public void setCustomer(Customer customer) {
        this.customer = customer;
    }

    public Employee getHandledBy() {
        return handledBy;
    }

    public void setHandledBy(Employee handledBy) {
        this.handledBy = handledBy;
    }

    public Order getOrder() {
        return order;
    }

    public void setOrder(Order order) {
        this.order = order;
    }
}
