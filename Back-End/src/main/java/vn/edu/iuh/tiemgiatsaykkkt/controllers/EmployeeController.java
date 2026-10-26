package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.EmployeeRequest;
import vn.edu.iuh.tiemgiatsaykkkt.services.EmployeeService;

@RestController
@RequestMapping("/api/employees")
public class EmployeeController {
    private final EmployeeService service;
    public EmployeeController(EmployeeService service) { this.service = service; }
    @GetMapping public Object getAll(@RequestParam(required = false) String keyword) { return service.findAll(keyword); }
    @GetMapping("/{id}") public ResponseEntity<?> get(@PathVariable Long id) { var result = service.findById(id); return result == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(result); }
    @PostMapping public ResponseEntity<?> create(@RequestBody EmployeeRequest request) { try { return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request)); } catch (IllegalArgumentException e) { return ResponseEntity.badRequest().body(e.getMessage()); } }
    @PutMapping("/{id}") public ResponseEntity<?> update(@PathVariable Long id, @RequestBody EmployeeRequest request) { try { var result = service.update(id, request); return result == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(result); } catch (IllegalArgumentException e) { return ResponseEntity.badRequest().body(e.getMessage()); } }
    @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id) { return service.deactivate(id) ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build(); }
}
