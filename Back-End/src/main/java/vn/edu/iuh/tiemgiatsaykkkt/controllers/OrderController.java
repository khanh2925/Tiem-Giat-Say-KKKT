package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.OrderImageRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.OrderItemRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.OrderRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.OrderResponse;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.services.OrderService;
import java.util.Optional;
import vn.edu.iuh.tiemgiatsaykkkt.security.CurrentUser;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;
    private final CurrentUser me;   // người đang đăng nhập (kiểm dữ liệu của mình)

    // GET /api/orders                    : tất cả đơn
    // GET /api/orders?status=PROCESSING  : lọc theo trạng thái
    @GetMapping
    public List<OrderResponse> getAll(@RequestParam(required = false) OrderStatus status) {
        if (status != null) {
            return orderService.findByStatus(status);
        }
        return orderService.findAll();
    }

    // GET /api/orders/1 : chi tiết 1 đơn
    // GET /api/orders/lookup?code=12&phone=0901000001 : tra cứu đơn không cần đăng nhập, phải đúng SĐT của đơn.
    // Người lạ chỉ thấy bản đã che (tiến độ, dịch vụ); chủ đơn đang đăng nhập thấy đầy đủ
    @GetMapping("/lookup")
    public OrderResponse lookup(@RequestParam Long code, @RequestParam String phone) {
        return orderService.lookup(code, phone, me.customerIdOrNull());
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrderResponse> getById(@PathVariable Long id) {
        OrderResponse order = orderService.findById(id);
        if (order != null) me.checkCustomer(order.getCustomerId());   // khách chỉ xem đơn của mình
        return ResponseEntity.of(Optional.ofNullable(order));
    }

    // GET /api/orders/customer/2 : lịch sử đơn của 1 khách hàng
    @GetMapping("/customer/{customerId}")
    public List<OrderResponse> getByCustomer(@PathVariable Long customerId) {
        me.checkCustomer(customerId);
        return orderService.findByCustomer(customerId);
    }

    // POST /api/orders : khách đặt hàng online
    @PostMapping
    public ResponseEntity<?> createOnline(@RequestBody OrderRequest request) {
        me.checkOwner(request.getCustomerId());   // chỉ chính khách đặt đơn online cho mình
        return ResponseEntity.status(HttpStatus.CREATED).body(orderService.createOnlineOrder(request));
    }

    // POST /api/orders/counter : nhân viên tạo đơn tại quầy
    @PostMapping("/counter")
    public ResponseEntity<?> createAtCounter(@RequestBody OrderRequest request) {
        request.setReceivingStaffId(me.id());   // nhân viên tiếp nhận là người đang đăng nhập, không tin mã gửi lên
        return ResponseEntity.status(HttpStatus.CREATED).body(orderService.createCounterOrder(request));
    }

    // PUT /api/orders/1/status?status=PROCESSING : đổi trạng thái đơn
    @PutMapping("/{id}/status")
    public ResponseEntity<OrderResponse> updateStatus(@PathVariable Long id, @RequestParam OrderStatus status) {
        return ResponseEntity.of(Optional.ofNullable(orderService.updateStatus(id, status, me.isStaff() ? me.id() : null)));
    }

    // ===== TIẾP NHẬN ĐỒ: thêm / sửa / bỏ dịch vụ (chỉ làm sau khi đã gọi xác nhận với khách) =====

    // POST /api/orders/1/details  body: {"serviceId":3,"quantity":1,"itemCondition":"Áo trắng có vết bẩn"}
    @PostMapping("/{orderId}/details")
    public ResponseEntity<?> addDetail(@PathVariable Long orderId, @RequestBody OrderItemRequest item) {
        OrderResponse order = orderService.addDetail(orderId, item);
        if (order == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(order);
    }

    // PUT /api/orders/1/details/3  body: {"quantity":4.5,"itemCondition":"2 áo bị sờn cổ"}
    @PutMapping("/{orderId}/details/{detailId}")
    public ResponseEntity<?> updateDetail(@PathVariable Long orderId,
                                          @PathVariable Long detailId,
                                          @RequestBody OrderItemRequest item) {
        return ResponseEntity.of(Optional.ofNullable(orderService.updateDetail(orderId, detailId, item)));
    }

    // DELETE /api/orders/1/details/3 : bỏ 1 dịch vụ khỏi đơn
    @DeleteMapping("/{orderId}/details/{detailId}")
    public ResponseEntity<?> removeDetail(@PathVariable Long orderId, @PathVariable Long detailId) {
        return ResponseEntity.of(Optional.ofNullable(orderService.removeDetail(orderId, detailId)));
    }

    // ===== ẢNH TIẾP NHẬN =====

    // POST /api/orders/1/images  body: {"imgUrl":"https://.../ao1.jpg","note":"Vết bẩn ở tay áo"}
    @PostMapping("/{orderId}/images")
    public ResponseEntity<?> addImage(@PathVariable Long orderId, @RequestBody OrderImageRequest request) {
        OrderResponse order = orderService.addImage(orderId, request);
        if (order == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(order);
    }

    // DELETE /api/orders/1/images/2 : xoá 1 ảnh chụp nhầm
    @DeleteMapping("/{orderId}/images/{imageId}")
    public ResponseEntity<OrderResponse> removeImage(@PathVariable Long orderId, @PathVariable Long imageId) {
        return ResponseEntity.of(Optional.ofNullable(orderService.removeImage(orderId, imageId)));
    }
}
