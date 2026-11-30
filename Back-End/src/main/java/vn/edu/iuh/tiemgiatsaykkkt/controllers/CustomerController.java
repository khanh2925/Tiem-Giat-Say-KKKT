package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.AddressRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.CustomerRequest;
import vn.edu.iuh.tiemgiatsaykkkt.services.CustomerService;
import java.util.Optional;
import vn.edu.iuh.tiemgiatsaykkkt.security.CurrentUser;

@RestController
@RequestMapping("/api/customers")
@RequiredArgsConstructor
public class CustomerController {
    private final CustomerService service;
    private final CurrentUser me;   // người đang đăng nhập (kiểm dữ liệu của mình)

    @GetMapping public Object getAll(@RequestParam(required = false) String keyword) { return service.findAll(keyword); }
    @GetMapping("/{id}") public ResponseEntity<?> get(@PathVariable Long id) { me.checkCustomer(id); return ResponseEntity.of(Optional.ofNullable(service.findById(id))); }
    @PostMapping public ResponseEntity<?> create(@Valid @RequestBody CustomerRequest request) { return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request)); }
    @PutMapping("/{id}") public ResponseEntity<?> update(@PathVariable Long id, @Valid @RequestBody CustomerRequest request) { return ResponseEntity.of(Optional.ofNullable(service.update(id, request))); }
    @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id) { return service.deactivate(id) ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build(); }
    @GetMapping("/{id}/addresses") public Object addresses(@PathVariable Long id) { me.checkCustomer(id); return service.addresses(id); }
    @PostMapping("/{id}/addresses") public ResponseEntity<?> addAddress(@PathVariable Long id, @Valid @RequestBody AddressRequest request) { me.checkOwner(id); return ResponseEntity.status(HttpStatus.CREATED).body(service.addAddress(id, request)); }
    @PutMapping("/{id}/addresses/{addressId}/default") public ResponseEntity<Void> setDefault(@PathVariable Long id, @PathVariable Long addressId) { me.checkOwner(id); return service.setDefaultAddress(id, addressId) ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build(); }
    @DeleteMapping("/{id}/addresses/{addressId}") public ResponseEntity<Void> deleteAddress(@PathVariable Long id, @PathVariable Long addressId) { me.checkOwner(id); return service.deleteAddress(id, addressId) ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build(); }
}
