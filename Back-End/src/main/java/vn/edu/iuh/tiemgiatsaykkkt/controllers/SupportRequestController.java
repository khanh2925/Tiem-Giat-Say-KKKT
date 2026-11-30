package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.SupportRequestRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.SupportRespondRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.SupportRequestResponse;
import vn.edu.iuh.tiemgiatsaykkkt.services.SupportRequestService;
import java.util.Optional;
import vn.edu.iuh.tiemgiatsaykkkt.security.CurrentUser;

import java.util.List;

@RestController
@RequestMapping("/api/support-requests")
@RequiredArgsConstructor
public class SupportRequestController {

    private final SupportRequestService service;
    private final CurrentUser me;   // người đang đăng nhập (kiểm dữ liệu của mình)

    // GET /api/support-requests                : tất cả, mới nhất trước
    // GET /api/support-requests?status=PENDING : lọc theo trạng thái
    @GetMapping
    public ResponseEntity<?> getAll(@RequestParam(required = false) String status) {
        return ResponseEntity.ok(service.findAll(status));
    }

    // GET /api/support-requests/customer/5 : yêu cầu của 1 khách
    @GetMapping("/customer/{customerId}")
    public List<SupportRequestResponse> getByCustomer(@PathVariable Long customerId) {
        me.checkCustomer(customerId);
        return service.findByCustomer(customerId);
    }

    // GET /api/support-requests/1 : chi tiết 1 yêu cầu
    @GetMapping("/{id}")
    public ResponseEntity<SupportRequestResponse> getById(@PathVariable Long id) {
        SupportRequestResponse res = service.findById(id);
        if (res != null) me.checkCustomer(res.getCustomerId());
        return ResponseEntity.of(Optional.ofNullable(res));
    }

    // POST /api/support-requests : khách gửi yêu cầu hỗ trợ
    @PostMapping
    public ResponseEntity<?> create(@Valid @RequestBody SupportRequestRequest request) {
        me.checkOwner(request.getCustomerId());
        SupportRequestResponse created = service.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // PUT /api/support-requests/1/reply : khách nhắn thêm vào yêu cầu của mình, body {"content": "..."}
    @PutMapping("/{id}/reply")
    public ResponseEntity<?> reply(@PathVariable Long id, @RequestBody java.util.Map<String, String> body) {
        SupportRequestResponse cur = service.findById(id);
        if (cur == null) return ResponseEntity.notFound().build();
        me.checkOwner(cur.getCustomerId());
        return ResponseEntity.ok(service.reply(id, body.get("content")));
    }

    // PUT /api/support-requests/1/respond : nhân viên phản hồi + đổi trạng thái
    @PutMapping("/{id}/respond")
    public ResponseEntity<?> respond(@PathVariable Long id, @Valid @RequestBody SupportRespondRequest request) {
        request.setEmployeeId(me.id());   // người xử lý là nhân viên đang đăng nhập, không tin mã gửi lên
        return ResponseEntity.of(Optional.ofNullable(service.respond(id, request)));
    }
}
