package vn.edu.iuh.tiemgiatsaykkkt.controllers;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.CreateAssignmentRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.DeliverConfirmRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.DeliveryFailRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.PickupConfirmRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.UpdateAssignmentRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.DeliveryAssignmentResponse;
import vn.edu.iuh.tiemgiatsaykkkt.enums.DeliveryStatus;
import vn.edu.iuh.tiemgiatsaykkkt.services.DeliveryAssignmentService;
import vn.edu.iuh.tiemgiatsaykkkt.services.PayOSService.DeliveryAction;
import vn.edu.iuh.tiemgiatsaykkkt.services.PayOSService.DeliveryCheckout;
import vn.edu.iuh.tiemgiatsaykkkt.security.CurrentUser;

import java.time.LocalDate;
import java.util.Collections;
import java.util.List;

@RestController
@RequestMapping("/api/delivery-assignments")
@RequiredArgsConstructor
public class DeliveryAssignmentController {

    private final DeliveryAssignmentService deliveryAssignmentService;
    private final CurrentUser me;   // người đang đăng nhập (kiểm dữ liệu của mình)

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
        List<DeliveryAssignmentResponse> tasks = deliveryAssignmentService.findMyTasks(me.shipperId(staffId), date, sessionId, type, status);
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
        // Shipper chỉ xem được lượt của chính mình (quầy / quản lý xem mọi lượt)
        if (me.is("SHIPPER") && !java.util.Objects.equals(res.getShipperId(), me.id())) {
            throw new org.springframework.security.access.AccessDeniedException("Không phải lượt của bạn");
        }
        return ResponseEntity.ok(res);
    }

    /**
     * Tạo mới một lượt phân công giao/lấy cho Shipper
     * (lỗi nghiệp vụ -> 400, không tìm thấy -> 404: do GlobalExceptionHandler xử lý)
     */
    @PostMapping
    public ResponseEntity<DeliveryAssignmentResponse> createAssignment(@Valid @RequestBody CreateAssignmentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(deliveryAssignmentService.createAssignment(request));
    }

    /**
     * Nhân viên quầy đổi lịch hoặc đổi shipper cho một lượt phân công chưa bắt đầu đi (ASSIGNED)
     */
    @PutMapping("/{id}")
    public ResponseEntity<DeliveryAssignmentResponse> updateAssignment(@PathVariable Long id,
                                                                       @Valid @RequestBody UpdateAssignmentRequest request) {
        return ResponseEntity.ok(deliveryAssignmentService.updateAssignment(id, request));
    }

    /**
     * Nhân viên quầy hủy một lượt phân công chưa bắt đầu đi (ASSIGNED)
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> cancelAssignment(@PathVariable Long id) {
        deliveryAssignmentService.cancelAssignment(id);
        return ResponseEntity.noContent().build();
    }

    /**
     * Shipper bấm Bắt đầu chuyến (chuyển sang DELIVERING)
     */
    @PutMapping("/{id}/start")
    public DeliveryAssignmentResponse startTrip(@PathVariable Long id, @RequestParam(required = false) Long staffId) {
        return deliveryAssignmentService.startTrip(id, me.shipperId(staffId));
    }

    /**
     * Shipper xác nhận lấy đồ thành công tại nhà khách
     */
    @PutMapping("/{id}/pickup-success")
    public DeliveryAssignmentResponse confirmPickup(@PathVariable Long id, @RequestParam(required = false) Long staffId,
                                                    @Valid @RequestBody(required = false) PickupConfirmRequest request) {
        return deliveryAssignmentService.confirmPickup(id, me.shipperId(staffId), request);
    }

    /**
     * Shipper xác nhận giao đồ sau khi đã thu đủ tiền
     */
    @PutMapping("/{id}/deliver-success")
    public DeliveryAssignmentResponse confirmDeliver(@PathVariable Long id, @RequestParam(required = false) Long staffId,
                                                     @Valid @RequestBody(required = false) DeliverConfirmRequest request) {
        return deliveryAssignmentService.confirmDeliver(id, me.shipperId(staffId), request);
    }

    @PutMapping("/{id}/payos")
    public DeliveryCheckout deliveryPayos(@PathVariable Long id, @RequestParam DeliveryAction action) {
        return deliveryAssignmentService.deliveryPayos(id, me.shipperId(null), action);
    }

    /**
     * Báo cáo lấy/giao không thành công kèm lý do
     */
    @PutMapping("/{id}/failed")
    public DeliveryAssignmentResponse reportFailure(@PathVariable Long id, @RequestParam(required = false) Long staffId,
                                                    @Valid @RequestBody DeliveryFailRequest request) {
        return deliveryAssignmentService.reportFailure(id, me.shipperId(staffId), request);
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
        List<DeliveryAssignmentResponse> history = deliveryAssignmentService.findHistory(me.shipperId(staffId), fromDate, toDate, sessionId, type, status);
        return ResponseEntity.ok(history);
    }
}
