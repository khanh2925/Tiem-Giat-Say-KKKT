package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.DeliveryAreaRepository;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/delivery-areas")
public class DeliveryAreaController {

    private final DeliveryAreaRepository repository;

    public DeliveryAreaController(DeliveryAreaRepository repository) {
        this.repository = repository;
    }

    // GET /api/delivery-areas : các khu vực tiệm đang giao nhận, để web khách chọn "tiệm tới lấy"
    // Trả map gọn (id, name, fee) thay vì entity để khỏi kéo theo quan hệ với đơn hàng
    @GetMapping
    public List<Map<String, Object>> getActive() {
        return repository.findAll().stream()
                .filter(a -> Boolean.TRUE.equals(a.getIsActive()))
                .map(a -> Map.<String, Object>of("id", a.getId(), "name", a.getName(), "fee", a.getFeePerTurn()))
                .toList();
    }
}
