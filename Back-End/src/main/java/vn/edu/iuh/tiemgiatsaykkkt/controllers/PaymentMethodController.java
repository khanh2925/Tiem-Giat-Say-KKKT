package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.PaymentMethodRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.PaymentMethodResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.PaymentMethod;
import vn.edu.iuh.tiemgiatsaykkkt.services.PaymentMethodService;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/payment-methods")
@RequiredArgsConstructor
public class PaymentMethodController {

    private final PaymentMethodService service;

    // GET /api/payment-methods
    @GetMapping
    public List<PaymentMethodResponse> getAll() {
        return service.findAll().stream().map(PaymentMethodController::toResponse).toList();
    }

    // GET /api/payment-methods/1
    @GetMapping("/{id}")
    public ResponseEntity<PaymentMethodResponse> getById(@PathVariable Long id) {
        return ResponseEntity.of(Optional.ofNullable(service.findById(id)).map(PaymentMethodController::toResponse));
    }

    // POST /api/payment-methods  body: {"name":"Chuyển khoản","description":"...","isActive":true}
    @PostMapping
    public PaymentMethodResponse create(@Valid @RequestBody PaymentMethodRequest request) {
        PaymentMethod method = toEntity(request);
        return toResponse(service.save(method));
    }

    // PUT /api/payment-methods/1
    @PutMapping("/{id}")
    public ResponseEntity<PaymentMethodResponse> update(@PathVariable Long id,
                                                        @Valid @RequestBody PaymentMethodRequest request) {
        PaymentMethod existing = service.findById(id);
        if (existing == null) {
            return ResponseEntity.notFound().build();
        }
        if (request.getName() != null) {
            existing.setName(request.getName());
        }
        if (request.getDescription() != null) {
            existing.setDescription(request.getDescription());
        }
        if (request.getIsActive() != null) {
            existing.setIsActive(request.getIsActive());
        }
        return ResponseEntity.ok(toResponse(service.save(existing)));
    }

    // DELETE /api/payment-methods/1
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (service.findById(id) == null) {
            return ResponseEntity.notFound().build();
        }
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    private static PaymentMethod toEntity(PaymentMethodRequest req) {
        PaymentMethod m = new PaymentMethod();
        m.setName(req.getName());
        m.setDescription(req.getDescription());
        m.setIsActive(req.getIsActive());
        return m;
    }

    private static PaymentMethodResponse toResponse(PaymentMethod m) {
        PaymentMethodResponse res = new PaymentMethodResponse();
        res.setId(m.getId());
        res.setName(m.getName());
        res.setDescription(m.getDescription());
        res.setIsActive(m.getIsActive());
        return res;
    }
}
