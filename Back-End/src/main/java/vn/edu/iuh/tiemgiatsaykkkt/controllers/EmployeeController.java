package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.EmployeeRequest;
import vn.edu.iuh.tiemgiatsaykkkt.services.EmployeeService;
import java.util.Optional;

@RestController
@RequestMapping("/api/employees")
@RequiredArgsConstructor
public class EmployeeController {
    private final EmployeeService service;
    @GetMapping public Object getAll(@RequestParam(required = false) String keyword) { return service.findAll(keyword); }
    @GetMapping("/{id}") public ResponseEntity<?> get(@PathVariable Long id) { return ResponseEntity.of(Optional.ofNullable(service.findById(id))); }
    @PostMapping public ResponseEntity<?> create(@RequestBody EmployeeRequest request) { return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request)); }
    @PutMapping("/{id}") public ResponseEntity<?> update(@PathVariable Long id, @RequestBody EmployeeRequest request) { return ResponseEntity.of(Optional.ofNullable(service.update(id, request))); }
    @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id) { return service.deactivate(id) ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build(); }
}
