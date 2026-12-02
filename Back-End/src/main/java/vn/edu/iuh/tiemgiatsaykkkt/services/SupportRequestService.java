package vn.edu.iuh.tiemgiatsaykkkt.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.SupportRequestRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.SupportRespondRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.SupportRequestResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Customer;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Employee;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.entities.SupportRequest;
import vn.edu.iuh.tiemgiatsaykkkt.enums.SupportStatus;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.CustomerRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.EmployeeRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.OrderRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.SupportRequestRepository;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

// Yêu cầu hỗ trợ: khách gửi, nhân viên phản hồi và đổi trạng thái
@Service
@RequiredArgsConstructor
public class SupportRequestService {

    private final SupportRequestRepository repository;
    private final CustomerRepository customerRepository;
    private final EmployeeRepository employeeRepository;
    private final OrderRepository orderRepository;

    // status null -> lấy tất cả
    @Transactional(readOnly = true)
    public List<SupportRequestResponse> findAll(String status) {
        if (status == null || status.isBlank()) {
            return toResponseList(repository.findAllByOrderByCreatedAtDesc());
        }
        return toResponseList(repository.findByStatusOrderByCreatedAtDesc(parseStatus(status)));
    }

    @Transactional(readOnly = true)
    public List<SupportRequestResponse> findByCustomer(Long customerId) {
        return toResponseList(repository.findByCustomerIdOrderByCreatedAtDesc(customerId));
    }

    @Transactional(readOnly = true)
    public SupportRequestResponse findById(Long id) {
        SupportRequest sr = repository.findById(id).orElse(null);
        return sr == null ? null : toResponse(sr);
    }

    @Transactional
    public SupportRequestResponse create(SupportRequestRequest request) {
        if (request.getCustomerId() == null) {
            throw new IllegalArgumentException("Thiếu mã khách hàng");
        }
        if (request.getTitle() == null || request.getTitle().trim().isEmpty()) {
            throw new IllegalArgumentException("Tiêu đề không được để trống");
        }
        if (request.getContent() == null || request.getContent().trim().isEmpty()) {
            throw new IllegalArgumentException("Nội dung không được để trống");
        }
        Customer customer = customerRepository.findById(request.getCustomerId()).orElse(null);
        if (customer == null) {
            throw new IllegalArgumentException("Không tìm thấy khách hàng id = " + request.getCustomerId());
        }

        SupportRequest sr = new SupportRequest();
        sr.setCustomer(customer);
        sr.setTitle(request.getTitle().trim());
        sr.setContent(request.getContent().trim());
        sr.setStatus(SupportStatus.PENDING);
        sr.setCreatedAt(LocalDateTime.now());

        // Đơn liên quan là tùy chọn, nhưng nếu có thì phải là đơn của khách này
        if (request.getOrderId() != null) {
            Order order = orderRepository.findById(request.getOrderId()).orElse(null);
            if (order == null) {
                throw new IllegalArgumentException("Không tìm thấy đơn hàng id = " + request.getOrderId());
            }
            if (order.getCustomer() == null || !customer.getId().equals(order.getCustomer().getId())) {
                throw new IllegalArgumentException("Đơn hàng này không thuộc về khách hàng");
            }
            sr.setOrder(order);
        }

        return toResponse(repository.save(sr));
    }

    // Trả về null nếu không tìm thấy yêu cầu
    @Transactional
    public SupportRequestResponse respond(Long id, SupportRespondRequest request) {
        SupportRequest sr = repository.findById(id).orElse(null);
        if (sr == null) {
            return null;
        }
        if (request.getEmployeeId() == null) {
            throw new IllegalArgumentException("Thiếu mã nhân viên xử lý");
        }
        Employee employee = employeeRepository.findById(request.getEmployeeId()).orElse(null);
        if (employee == null) {
            throw new IllegalArgumentException("Không tìm thấy nhân viên id = " + request.getEmployeeId());
        }
        // Không gửi status thì mặc định chuyển sang đang xử lý
        SupportStatus status = (request.getStatus() == null || request.getStatus().isBlank())
                ? SupportStatus.PROCESSING : parseStatus(request.getStatus());

        if (request.getResponse() != null && !request.getResponse().isBlank()) {
            String trimmed = request.getResponse().trim();
            // Nếu khác nội dung hiện tại thì nối thêm dòng kèm giờ để giữ lịch sử hội thoại;
            // nếu giống hệt (nhân viên chỉ bấm Đánh dấu đã xử lý / Đóng mà không nhập thêm) thì giữ nguyên
            if (!trimmed.equals(sr.getResponse())) {
                String line = "[" + LocalDateTime.now().format(java.time.format.DateTimeFormatter.ofPattern("HH:mm:ss dd/MM")) + "] " + trimmed;
                sr.setResponse(sr.getResponse() == null || sr.getResponse().isBlank() ? line : sr.getResponse() + "\n" + line);
            }
        }
        sr.setHandledBy(employee);
        sr.setStatus(status);
        if (status == SupportStatus.RESOLVED || status == SupportStatus.CLOSED) {
            sr.setResolvedAt(LocalDateTime.now());
        } else {
            sr.setResolvedAt(null);
        }

        return toResponse(repository.save(sr));
    }

    // Khách nhắn thêm vào yêu cầu: nối vào cuối kèm giờ, đưa yêu cầu về Chờ xử lý để quầy thấy
    @Transactional
    public SupportRequestResponse reply(Long id, String text) {
        SupportRequest sr = repository.findById(id).orElse(null);
        if (sr == null) return null;
        if (text == null || text.isBlank()) throw new IllegalArgumentException("Nhập nội dung tin nhắn");
        String line = "[" + LocalDateTime.now().format(java.time.format.DateTimeFormatter.ofPattern("HH:mm:ss dd/MM")) + "] " + text.trim();
        sr.setCustomerReply(sr.getCustomerReply() == null ? line : sr.getCustomerReply() + "\n" + line);
        sr.setStatus(SupportStatus.PENDING);
        sr.setResolvedAt(null);
        return toResponse(repository.save(sr));
    }

    private SupportStatus parseStatus(String status) {
        try {
            return SupportStatus.valueOf(status.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Trạng thái không hợp lệ: " + status
                    + " (chỉ nhận PENDING, PROCESSING, RESOLVED, CLOSED)");
        }
    }

    private SupportRequestResponse toResponse(SupportRequest sr) {
        SupportRequestResponse res = new SupportRequestResponse();
        res.setId(sr.getId());
        res.setTitle(sr.getTitle());
        res.setContent(sr.getContent());
        res.setResponse(sr.getResponse());
        res.setCustomerReply(sr.getCustomerReply());
        res.setStatus(sr.getStatus() != null ? sr.getStatus().name() : null);
        res.setCreatedAt(sr.getCreatedAt());
        res.setResolvedAt(sr.getResolvedAt());
        if (sr.getCustomer() != null) {
            res.setCustomerId(sr.getCustomer().getId());
            res.setCustomerName(sr.getCustomer().getName());
            res.setCustomerPhone(sr.getCustomer().getPhoneNumber());
        }
        if (sr.getOrder() != null) {
            res.setOrderId(sr.getOrder().getId());
        }
        if (sr.getHandledBy() != null) {
            res.setHandledById(sr.getHandledBy().getId());
            res.setHandledByName(sr.getHandledBy().getName());
        }
        return res;
    }

    private List<SupportRequestResponse> toResponseList(List<SupportRequest> list) {
        List<SupportRequestResponse> result = new ArrayList<>();
        for (SupportRequest sr : list) {
            result.add(toResponse(sr));
        }
        return result;
    }
}
