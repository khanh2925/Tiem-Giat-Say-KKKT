package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.EmployeeRequest;
import vn.edu.iuh.tiemgiatsaykkkt.exceptions.ResourceNotFoundException;
import vn.edu.iuh.tiemgiatsaykkkt.services.EmployeeService;
import java.util.Optional;

@RestController
@RequestMapping("/api/employees")
@RequiredArgsConstructor
public class EmployeeController {
    private final EmployeeService service;
    @GetMapping public Object getAll(@RequestParam(required = false) String keyword) { return service.findAll(keyword); }
    @GetMapping("/{id}") public ResponseEntity<?> get(@PathVariable Long id) {
        return ResponseEntity.ok(Optional.ofNullable(service.findById(id))
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhân viên id = " + id)));
    }
    @PostMapping public ResponseEntity<?> create(@Valid @RequestBody EmployeeRequest request) { return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request)); }
    @PutMapping("/{id}") public ResponseEntity<?> update(@PathVariable Long id, @Valid @RequestBody EmployeeRequest request) {
        return ResponseEntity.ok(Optional.ofNullable(service.update(id, request))
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhân viên id = " + id)));
    }
    @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!service.deactivate(id)) throw new ResourceNotFoundException("Không tìm thấy nhân viên id = " + id);
        return ResponseEntity.noContent().build();
    }
}
