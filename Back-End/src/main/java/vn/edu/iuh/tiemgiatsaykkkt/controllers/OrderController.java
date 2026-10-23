package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.OrderImageRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.OrderItemRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.OrderRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.OrderResponse;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.services.OrderService;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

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
    @GetMapping("/{id}")
    public ResponseEntity<OrderResponse> getById(@PathVariable Long id) {
        OrderResponse order = orderService.findById(id);
        if (order == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(order);
    }

    // GET /api/orders/customer/2 : lịch sử đơn của 1 khách hàng
    @GetMapping("/customer/{customerId}")
    public List<OrderResponse> getByCustomer(@PathVariable Long customerId) {
        return orderService.findByCustomer(customerId);
    }

    // POST /api/orders : khách đặt hàng online
    @PostMapping
    public ResponseEntity<?> createOnline(@RequestBody OrderRequest request) {
        try {
            return ResponseEntity.status(HttpStatus.CREATED).body(orderService.createOnlineOrder(request));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());   // 400 + lý do
        }
    }

    // POST /api/orders/counter : nhân viên tạo đơn tại quầy
    @PostMapping("/counter")
    public ResponseEntity<?> createAtCounter(@RequestBody OrderRequest request) {
        try {
            return ResponseEntity.status(HttpStatus.CREATED).body(orderService.createCounterOrder(request));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // PUT /api/orders/1/status?status=PROCESSING : đổi trạng thái đơn
    @PutMapping("/{id}/status")
    public ResponseEntity<OrderResponse> updateStatus(@PathVariable Long id, @RequestParam OrderStatus status) {
        OrderResponse order = orderService.updateStatus(id, status);
        if (order == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(order);
    }

    // ===== TIẾP NHẬN ĐỒ: thêm / sửa / bỏ dịch vụ (chỉ làm sau khi đã gọi xác nhận với khách) =====

    // POST /api/orders/1/details  body: {"serviceId":3,"quantity":1,"itemCondition":"Áo trắng có vết bẩn"}
    @PostMapping("/{orderId}/details")
    public ResponseEntity<?> addDetail(@PathVariable Long orderId, @RequestBody OrderItemRequest item) {
        try {
            OrderResponse order = orderService.addDetail(orderId, item);
            if (order == null) {
                return ResponseEntity.notFound().build();
            }
            return ResponseEntity.status(HttpStatus.CREATED).body(order);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // PUT /api/orders/1/details/3  body: {"quantity":4.5,"itemCondition":"2 áo bị sờn cổ"}
    @PutMapping("/{orderId}/details/{detailId}")
    public ResponseEntity<?> updateDetail(@PathVariable Long orderId,
                                          @PathVariable Long detailId,
                                          @RequestBody OrderItemRequest item) {
        try {
            OrderResponse order = orderService.updateDetail(orderId, detailId, item);
            if (order == null) {
                return ResponseEntity.notFound().build();
            }
            return ResponseEntity.ok(order);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // DELETE /api/orders/1/details/3 : bỏ 1 dịch vụ khỏi đơn
    @DeleteMapping("/{orderId}/details/{detailId}")
    public ResponseEntity<?> removeDetail(@PathVariable Long orderId, @PathVariable Long detailId) {
        try {
            OrderResponse order = orderService.removeDetail(orderId, detailId);
            if (order == null) {
                return ResponseEntity.notFound().build();
            }
            return ResponseEntity.ok(order);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // ===== ẢNH TIẾP NHẬN =====

    // POST /api/orders/1/images  body: {"imgUrl":"https://.../ao1.jpg","note":"Vết bẩn ở tay áo"}
    @PostMapping("/{orderId}/images")
    public ResponseEntity<?> addImage(@PathVariable Long orderId, @RequestBody OrderImageRequest request) {
        try {
            OrderResponse order = orderService.addImage(orderId, request);
            if (order == null) {
                return ResponseEntity.notFound().build();
            }
            return ResponseEntity.status(HttpStatus.CREATED).body(order);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // DELETE /api/orders/1/images/2 : xoá 1 ảnh chụp nhầm
    @DeleteMapping("/{orderId}/images/{imageId}")
    public ResponseEntity<OrderResponse> removeImage(@PathVariable Long orderId, @PathVariable Long imageId) {
        OrderResponse order = orderService.removeImage(orderId, imageId);
        if (order == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(order);
    }
}
