package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class ApiController {

    @GetMapping
    public ResponseEntity<?> status() {
        return ResponseEntity.ok(Map.of(
                "message", "Tiem giat say KKKT API is running",
                "status", "UP",
                "testEndpoint", "/api/test"
        ));
    }
}
