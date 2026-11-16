package vn.edu.iuh.tiemgiatsaykkkt.orderlog;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.OrderRepository;
import vn.edu.iuh.tiemgiatsaykkkt.security.CurrentUser;

import java.util.List;

// GET /api/orders/{id}/logs : dòng thời gian của đơn (đọc từ MongoDB). Quầy, quản lý, shipper hoặc chính khách của đơn.
@RestController
@RequiredArgsConstructor
public class OrderLogController {

    private final OrderLogService orderLogService;
    private final OrderRepository orderRepository;
    private final CurrentUser me;

    @GetMapping("/api/orders/{id}/logs")
    public ResponseEntity<List<OrderLog>> logs(@PathVariable Long id) {
        Order order = orderRepository.findById(id).orElse(null);
        if (order == null) return ResponseEntity.notFound().build();
        if (!me.is("SHIPPER")) me.checkCustomer(order.getCustomer() == null ? null : order.getCustomer().getId());
        return ResponseEntity.ok(orderLogService.findByOrder(id));
    }
}
