package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.entities.PaymentMethod;
import vn.edu.iuh.tiemgiatsaykkkt.services.PaymentMethodService;

import java.util.List;

@RestController
@RequestMapping("/api/payment-methods")
public class PaymentMethodController {

    private final PaymentMethodService service;

    public PaymentMethodController(PaymentMethodService service) {
        this.service = service;
    }

    // GET /api/payment-methods
    @GetMapping
    public List<PaymentMethod> getAll() {
        return service.findAll();
    }

    // GET /api/payment-methods/1
    @GetMapping("/{id}")
    public ResponseEntity<PaymentMethod> getById(@PathVariable Long id) {
        PaymentMethod method = service.findById(id);
        if (method == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(method);
    }

    // POST /api/payment-methods  body: {"name":"Chuyển khoản","description":"...","isActive":true}
    @PostMapping
    public PaymentMethod create(@RequestBody PaymentMethod method) {
        return service.save(method);
    }

    // PUT /api/payment-methods/1
    @PutMapping("/{id}")
    public ResponseEntity<PaymentMethod> update(@PathVariable Long id, @RequestBody PaymentMethod method) {
        if (service.findById(id) == null) {
            return ResponseEntity.notFound().build();
        }
        method.setId(id);
        return ResponseEntity.ok(service.save(method));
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
}
