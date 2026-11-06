package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.CreateAssignmentRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.DeliverConfirmRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.DeliveryFailRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.PickupConfirmRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.DeliveryAssignmentResponse;
import vn.edu.iuh.tiemgiatsaykkkt.enums.DeliveryStatus;
import vn.edu.iuh.tiemgiatsaykkkt.services.DeliveryAssignmentService;

import java.time.LocalDate;
import java.util.Collections;
import java.util.List;

@RestController
@RequestMapping("/api/delivery-assignments")
@CrossOrigin(origins = "*")
public class DeliveryAssignmentController {

    private final DeliveryAssignmentService deliveryAssignmentService;

    public DeliveryAssignmentController(DeliveryAssignmentService deliveryAssignmentService) {
        this.deliveryAssignmentService = deliveryAssignmentService;
    }

    /**
     * Lấy danh sách nhiệm vụ lấy/giao của shipper
     */
    @GetMapping("/my-tasks")
    public ResponseEntity<List<DeliveryAssignmentResponse>> getMyTasks(
            @RequestParam(required = false) Long staffId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) Long sessionId,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) DeliveryStatus status
    ) {
        List<DeliveryAssignmentResponse> tasks = deliveryAssignmentService.findMyTasks(staffId, date, sessionId, type, status);
        return ResponseEntity.ok(tasks);
    }

    /**
     * Tra cứu chi tiết 1 lượt phân công
     */
    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id) {
        DeliveryAssignmentResponse res = deliveryAssignmentService.findById(id);
        if (res == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Collections.singletonMap("error", "Không tìm thấy lượt phân công với id: " + id));
        }
        return ResponseEntity.ok(res);
    }

    /**
     * Tạo mới một lượt phân công giao/lấy cho Shipper
     */
    @PostMapping
    public ResponseEntity<?> createAssignment(@RequestBody CreateAssignmentRequest request) {
        try {
            DeliveryAssignmentResponse res = deliveryAssignmentService.createAssignment(request);
            return ResponseEntity.status(HttpStatus.CREATED).body(res);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    /**
     * Shipper bấm Bắt đầu chuyến (chuyển sang DELIVERING)
     */
    @PutMapping("/{id}/start")
    public ResponseEntity<?> startTrip(
            @PathVariable Long id,
            @RequestParam(required = false) Long staffId
    ) {
        try {
            DeliveryAssignmentResponse res = deliveryAssignmentService.startTrip(id, staffId);
            if (res == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Collections.singletonMap("error", "Không tìm thấy lượt phân công với id: " + id));
            }
            return ResponseEntity.ok(res);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    /**
     * Shipper xác nhận lấy đồ thành công tại nhà khách
     */
    @PutMapping("/{id}/pickup-success")
    public ResponseEntity<?> confirmPickup(
            @PathVariable Long id,
            @RequestParam(required = false) Long staffId,
            @RequestBody(required = false) PickupConfirmRequest request
    ) {
        try {
            DeliveryAssignmentResponse res = deliveryAssignmentService.confirmPickup(id, staffId, request);
            if (res == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Collections.singletonMap("error", "Không tìm thấy lượt phân công với id: " + id));
            }
            return ResponseEntity.ok(res);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    /**
     * Shipper xác nhận giao đồ thành công & khách đã chuyển khoản
     */
    @PutMapping("/{id}/deliver-success")
    public ResponseEntity<?> confirmDeliver(
            @PathVariable Long id,
            @RequestParam(required = false) Long staffId,
            @RequestBody(required = false) DeliverConfirmRequest request
    ) {
        try {
            DeliveryAssignmentResponse res = deliveryAssignmentService.confirmDeliver(id, staffId, request);
            if (res == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Collections.singletonMap("error", "Không tìm thấy lượt phân công với id: " + id));
            }
            return ResponseEntity.ok(res);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    /**
     * Báo cáo lấy/giao không thành công kèm lý do
     */
    @PutMapping("/{id}/failed")
    public ResponseEntity<?> reportFailure(
            @PathVariable Long id,
            @RequestParam(required = false) Long staffId,
            @RequestBody(required = false) DeliveryFailRequest request
    ) {
        try {
            DeliveryAssignmentResponse res = deliveryAssignmentService.reportFailure(id, staffId, request);
            if (res == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Collections.singletonMap("error", "Không tìm thấy lượt phân công với id: " + id));
            }
            return ResponseEntity.ok(res);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Collections.singletonMap("error", e.getMessage()));
        }
    }

    /**
     * Tra cứu lịch sử các chuyến giao nhận (Shipper & Quản lý)
     */
    @GetMapping("/history")
    public ResponseEntity<List<DeliveryAssignmentResponse>> getHistory(
            @RequestParam(required = false) Long staffId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) Long sessionId,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) DeliveryStatus status
    ) {
        List<DeliveryAssignmentResponse> history = deliveryAssignmentService.findHistory(staffId, fromDate, toDate, sessionId, type, status);
        return ResponseEntity.ok(history);
    }
}
