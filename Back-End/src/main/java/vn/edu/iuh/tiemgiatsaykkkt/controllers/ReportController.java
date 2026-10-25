package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.services.ReportService;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/reports")
public class ReportController {
    private final ReportService service;
    public ReportController(ReportService service) { this.service = service; }
    @GetMapping("/summary")
    public ResponseEntity<?> summary(@RequestParam(required = false) LocalDate from, @RequestParam(required = false) LocalDate to) {
        try { return ResponseEntity.ok(service.summary(from, to)); } catch (IllegalArgumentException e) { return ResponseEntity.badRequest().body(e.getMessage()); }
    }
}
