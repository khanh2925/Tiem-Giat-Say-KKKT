package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController                 // class này trả về DỮ LIỆU (JSON/chuỗi), không trả trang HTML
@RequestMapping("/api/test")
public class TestController {

    // GET http://localhost:8080/api/test
    @GetMapping
    public String hello() {
        return "Back-End Tiệm giặt sấy KKKT đã chạy!";
    }
}
