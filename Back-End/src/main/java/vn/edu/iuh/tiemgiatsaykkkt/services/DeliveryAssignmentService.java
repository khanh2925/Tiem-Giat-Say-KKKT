package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.CreateAssignmentRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.DeliverConfirmRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.DeliveryFailRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.PickupConfirmRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.DeliveryAssignmentResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.*;
import vn.edu.iuh.tiemgiatsaykkkt.enums.DeliveryStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.PaymentStatus;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class DeliveryAssignmentService {

    private final DeliveryAssignmentRepository deliveryAssignmentRepository;
    private final DeliveryImageRepository deliveryImageRepository;
    private final OrderRepository orderRepository;
    private final EmployeeRepository employeeRepository;
    private final DeliverySessionRepository deliverySessionRepository;
    private final DeliveryAreaRepository deliveryAreaRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentMethodRepository paymentMethodRepository;

    public DeliveryAssignmentService(
            DeliveryAssignmentRepository deliveryAssignmentRepository,
            DeliveryImageRepository deliveryImageRepository,
            OrderRepository orderRepository,
            EmployeeRepository employeeRepository,
            DeliverySessionRepository deliverySessionRepository,
            DeliveryAreaRepository deliveryAreaRepository,
            PaymentRepository paymentRepository,
            PaymentMethodRepository paymentMethodRepository
    ) {
        this.deliveryAssignmentRepository = deliveryAssignmentRepository;
        this.deliveryImageRepository = deliveryImageRepository;
        this.orderRepository = orderRepository;
        this.employeeRepository = employeeRepository;
        this.deliverySessionRepository = deliverySessionRepository;
        this.deliveryAreaRepository = deliveryAreaRepository;
        this.paymentRepository = paymentRepository;
        this.paymentMethodRepository = paymentMethodRepository;
    }

    public List<DeliveryAssignmentResponse> findMyTasks(Long staffId, LocalDate date, Long sessionId, String assignmentType, DeliveryStatus status) {
        List<DeliveryAssignment> list = deliveryAssignmentRepository.findTasks(staffId, date, sessionId, assignmentType, status);
        return list.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    public List<DeliveryAssignmentResponse> findHistory(Long staffId, LocalDate fromDate, LocalDate toDate, Long sessionId, String assignmentType, DeliveryStatus status) {
        List<DeliveryAssignment> list = deliveryAssignmentRepository.findHistory(staffId, fromDate, toDate, sessionId, assignmentType, status);
        return list.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    public DeliveryAssignmentResponse findById(Long id) {
        DeliveryAssignment assignment = deliveryAssignmentRepository.findById(id).orElse(null);
        if (assignment == null) {
            return null;
        }
        return mapToResponse(assignment);
    }

    @Transactional
    public DeliveryAssignmentResponse startTrip(Long id, Long staffId) {
        DeliveryAssignment assignment = deliveryAssignmentRepository.findById(id).orElse(null);
        if (assignment == null) {
            return null;
        }

        if (staffId != null && assignment.getDeliveryStaff() != null && !assignment.getDeliveryStaff().getId().equals(staffId)) {
            throw new IllegalArgumentException("Nhiệm vụ này thuộc về nhân viên khác, không được phép thao tác");
        }

        assignment.setDeliveryStatus(DeliveryStatus.DELIVERING);

        // Nếu là chiều giao đồ (RETURN) và đơn hàng đang ở tiệm chờ giao -> chuyển đơn sang DELIVERING
        if ("RETURN".equalsIgnoreCase(assignment.getAssignmentType())) {
            Order order = assignment.getOrder();
            if (order != null && (order.getStatus() == OrderStatus.READY_FOR_PICKUP 
                    || order.getStatus() == OrderStatus.PROCESSING
                    || order.getStatus() == OrderStatus.FAILED)) {
                order.setStatus(OrderStatus.DELIVERING);
                orderRepository.save(order);
            }
        }

        assignment = deliveryAssignmentRepository.save(assignment);
        DeliveryAssignmentResponse response = mapToResponse(assignment);
        response.setMessage("Bắt đầu chuyến thành công");
        return response;
    }

    @Transactional
    public DeliveryAssignmentResponse confirmPickup(Long id, Long staffId, PickupConfirmRequest request) {
        DeliveryAssignment assignment = deliveryAssignmentRepository.findById(id).orElse(null);
        if (assignment == null) {
            return null;
        }

        if (staffId != null && assignment.getDeliveryStaff() != null && !assignment.getDeliveryStaff().getId().equals(staffId)) {
            throw new IllegalArgumentException("Nhiệm vụ này thuộc về nhân viên khác, không được phép thao tác");
        }

        assignment.setDeliveryStatus(DeliveryStatus.DELIVERED);
        assignment.setDeliveredAt(LocalDateTime.now());

        // Lưu ảnh nếu có
        if (request != null && request.getImgUrl() != null && !request.getImgUrl().trim().isEmpty()) {
            DeliveryImage image = new DeliveryImage();
            image.setImgUrl(request.getImgUrl().trim());
            image.setDeliveryAssignment(assignment);
            deliveryImageRepository.save(image);
        }

        // Cập nhật trạng thái đơn hàng và ghi nhận số túi
        Order order = assignment.getOrder();
        if (order != null) {
            order.setReceivedDate(LocalDateTime.now());
            // Theo mục 6.1 và 6.2 NghiepVu_ChucNang.md: Ship lấy đồ về tiệm -> chuyển PENDING_PAYMENT (chờ tiệm cân, kiểm đồ, chốt giá)
            order.setStatus(OrderStatus.PENDING_PAYMENT);

            StringBuilder noteBuilder = new StringBuilder();
            if (order.getNote() != null && !order.getNote().isEmpty()) {
                noteBuilder.append(order.getNote()).append("\n");
            }
            noteBuilder.append("[Lấy hàng thành công lúc ").append(LocalDateTime.now().format(DateTimeFormatter.ofPattern("HH:mm:ss dd/MM/yyyy"))).append("]");
            if (request != null && request.getBagCount() != null) {
                noteBuilder.append(" - Số túi: ").append(request.getBagCount());
            }
            if (request != null && request.getNote() != null && !request.getNote().trim().isEmpty()) {
                noteBuilder.append(" - Ghi chú: ").append(request.getNote().trim());
            }
            order.setNote(noteBuilder.toString());
            orderRepository.save(order);
        }

        assignment = deliveryAssignmentRepository.save(assignment);
        DeliveryAssignmentResponse response = mapToResponse(assignment);
        response.setMessage("Xác nhận lấy đồ thành công");
        return response;
    }

    @Transactional
    public DeliveryAssignmentResponse confirmDeliver(Long id, Long staffId, DeliverConfirmRequest request) {
        DeliveryAssignment assignment = deliveryAssignmentRepository.findById(id).orElse(null);
        if (assignment == null) {
            return null;
        }

        if (staffId != null && assignment.getDeliveryStaff() != null && !assignment.getDeliveryStaff().getId().equals(staffId)) {
            throw new IllegalArgumentException("Nhiệm vụ này thuộc về nhân viên khác, không được phép thao tác");
        }

        assignment.setDeliveryStatus(DeliveryStatus.DELIVERED);
        assignment.setDeliveredAt(LocalDateTime.now());

        // Lưu ảnh chụp nếu có
        if (request != null && request.getImgUrl() != null && !request.getImgUrl().trim().isEmpty()) {
            DeliveryImage image = new DeliveryImage();
            image.setImgUrl(request.getImgUrl().trim());
            image.setDeliveryAssignment(assignment);
            deliveryImageRepository.save(image);
        }

        // Cập nhật đơn hàng
        Order order = assignment.getOrder();
        if (order != null) {
            order.setReturnedDate(LocalDateTime.now());

            // Xác nhận chuyển khoản thanh toán
            if (request != null && Boolean.TRUE.equals(request.getIsPaymentConfirmed())) {
                order.setStatus(OrderStatus.COMPLETED);
                Payment payment = paymentRepository.findByOrderId(order.getId());
                if (payment == null) {
                    payment = new Payment();
                    payment.setOrder(order);
                    payment.setAmount(order.getTotalPrice() != null ? order.getTotalPrice() : 0.0);
                    PaymentMethod method = paymentMethodRepository.findAll().stream()
                            .filter(m -> m.getName().toLowerCase().contains("chuyển khoản") || m.getName().toLowerCase().contains("ngân hàng"))
                            .findFirst()
                            .orElse(paymentMethodRepository.findAll().stream().findFirst().orElse(null));
                    payment.setPaymentMethod(method);
                }
                payment.setStatus(PaymentStatus.SUCCESS);
                payment.setPaymentDate(LocalDateTime.now());
                if (payment.getTransactionId() == null || payment.getTransactionId().isEmpty()) {
                    payment.setTransactionId("BANK_TRANSFER_" + System.currentTimeMillis());
                }
                paymentRepository.save(payment);
            } else {
                order.setStatus(OrderStatus.SHIPPED);
            }

            StringBuilder noteBuilder = new StringBuilder();
            if (order.getNote() != null && !order.getNote().isEmpty()) {
                noteBuilder.append(order.getNote()).append("\n");
            }
            noteBuilder.append("[Giao hàng thành công lúc ").append(LocalDateTime.now().format(DateTimeFormatter.ofPattern("HH:mm:ss dd/MM/yyyy"))).append("]");
            if (request != null && Boolean.TRUE.equals(request.getIsPaymentConfirmed())) {
                noteBuilder.append(" - Đã xác nhận khách chuyển khoản vào tài khoản tiệm");
            }
            if (request != null && request.getNote() != null && !request.getNote().trim().isEmpty()) {
                noteBuilder.append(" - Ghi chú: ").append(request.getNote().trim());
            }
            order.setNote(noteBuilder.toString());
            orderRepository.save(order);
        }

        assignment = deliveryAssignmentRepository.save(assignment);
        DeliveryAssignmentResponse response = mapToResponse(assignment);
        response.setMessage("Xác nhận giao hàng thành công");
        return response;
    }

    @Transactional
    public DeliveryAssignmentResponse reportFailure(Long id, Long staffId, DeliveryFailRequest request) {
        DeliveryAssignment assignment = deliveryAssignmentRepository.findById(id).orElse(null);
        if (assignment == null) {
            return null;
        }

        if (staffId != null && assignment.getDeliveryStaff() != null && !assignment.getDeliveryStaff().getId().equals(staffId)) {
            throw new IllegalArgumentException("Nhiệm vụ này thuộc về nhân viên khác, không được phép thao tác");
        }

        assignment.setDeliveryStatus(DeliveryStatus.FAILED);
        Order order = assignment.getOrder();
        String reason = (request != null && request.getReason() != null && !request.getReason().trim().isEmpty()) 
                ? request.getReason().trim() : "Khách không liên lạc được";

        if (order != null) {
            if ("RETURN".equalsIgnoreCase(assignment.getAssignmentType())) {
                // Đếm số lần giao thất bại
                long failCount = deliveryAssignmentRepository.countByOrderIdAndAssignmentTypeAndDeliveryStatus(order.getId(), "RETURN", DeliveryStatus.FAILED) + 1;
                if (request != null && request.getAttemptCount() != null && request.getAttemptCount() > 0) {
                    failCount = request.getAttemptCount();
                }

                StringBuilder noteBuilder = new StringBuilder();
                if (order.getNote() != null && !order.getNote().isEmpty()) {
                    noteBuilder.append(order.getNote()).append("\n");
                }

                if (failCount >= 2) {
                    // Quy tắc giao hụt 2 lần -> hủy giao tận nhà, khách tự đến quầy lấy
                    order.setStatus(OrderStatus.READY_FOR_PICKUP);
                    order.setReceiverStreet(null);
                    order.setIsPickup(false);
                    noteBuilder.append("[Giao hụt lần 2: ").append(reason)
                            .append(" -> Tự động huỷ giao tận nhà, chuyển đơn sang KHÁCH TỰ ĐẾN QUẦY LẤY]");
                } else {
                    // Giao hụt lần 1 -> giữ đơn chờ hẹn ca sau
                    order.setStatus(OrderStatus.FAILED);
                    noteBuilder.append("[Giao hụt lần 1: ").append(reason)
                            .append(" -> Mang đồ về tiệm cất, chuyển trạng thái Giao thất bại để hẹn lại]");
                }
                order.setNote(noteBuilder.toString());
                orderRepository.save(order);
            } else {
                // Chiều lấy đồ (PICKUP) thất bại
                StringBuilder noteBuilder = new StringBuilder();
                if (order.getNote() != null && !order.getNote().isEmpty()) {
                    noteBuilder.append(order.getNote()).append("\n");
                }
                noteBuilder.append("[Lấy đồ thất bại: ").append(reason).append(" -> Chờ tiệm liên hệ lại hẹn ca khác]");
                order.setNote(noteBuilder.toString());
                orderRepository.save(order);
            }
        }

        assignment = deliveryAssignmentRepository.save(assignment);
        DeliveryAssignmentResponse response = mapToResponse(assignment);
        response.setMessage("Báo cáo giao nhận không thành công đã được ghi nhận");
        return response;
    }

    @Transactional
    public DeliveryAssignmentResponse createAssignment(CreateAssignmentRequest request) {
        if (request == null || request.getOrderId() == null) {
            throw new IllegalArgumentException("Thông tin đơn hàng không được để trống");
        }

        Order order = orderRepository.findById(request.getOrderId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng với id: " + request.getOrderId()));

        if (order.getStatus() == OrderStatus.FAILED) {
            order.setStatus(OrderStatus.READY_FOR_PICKUP);
            orderRepository.save(order);
        }

        DeliveryAssignment assignment = new DeliveryAssignment();
        assignment.setOrder(order);
        assignment.setAssignmentType(request.getAssignmentType() != null ? request.getAssignmentType().toUpperCase() : "RETURN");
        assignment.setDeliveryStatus(DeliveryStatus.ASSIGNED);
        assignment.setExpectedDeliveryDate(request.getExpectedDeliveryDate() != null ? request.getExpectedDeliveryDate() : LocalDate.now());

        if (request.getDeliveryStaffId() != null) {
            Employee staff = employeeRepository.findById(request.getDeliveryStaffId()).orElse(null);
            assignment.setDeliveryStaff(staff);
        }

        if (request.getDeliverySessionId() != null) {
            DeliverySession session = deliverySessionRepository.findById(request.getDeliverySessionId()).orElse(null);
            assignment.setDeliverySession(session);
        }

        if (request.getDeliveryAreaId() != null) {
            DeliveryArea area = deliveryAreaRepository.findById(request.getDeliveryAreaId()).orElse(null);
            assignment.setDeliveryArea(area);
        } else if (order.getDeliveryArea() != null) {
            assignment.setDeliveryArea(order.getDeliveryArea());
        }

        assignment = deliveryAssignmentRepository.save(assignment);
        return mapToResponse(assignment);
    }

    private DeliveryAssignmentResponse mapToResponse(DeliveryAssignment da) {
        DeliveryAssignmentResponse res = new DeliveryAssignmentResponse();
        res.setId(da.getId());
        res.setExpectedDeliveryDate(da.getExpectedDeliveryDate());
        res.setDeliveredAt(da.getDeliveredAt());
        res.setDeliveryStatus(da.getDeliveryStatus());
        res.setAssignmentType(da.getAssignmentType());

        if (da.getOrder() != null) {
            Order o = da.getOrder();
            res.setOrderId(o.getId());
            res.setOrderStatus(o.getStatus());
            res.setTotalPrice(o.getTotalPrice());
            res.setOrderNote(o.getNote());
            res.setReceiverName(o.getReceiverName());
            res.setReceiverPhone(o.getReceiverPhone());

            // Tên và SĐT khách
            if (o.getCustomer() != null && o.getCustomer().getName() != null) {
                res.setCustomerName(o.getCustomer().getName());
                res.setCustomerPhone(o.getCustomer().getPhoneNumber());
            } else {
                res.setCustomerName(o.getCustomerName() != null ? o.getCustomerName() : o.getReceiverName());
                res.setCustomerPhone(o.getCustomerPhone() != null ? o.getCustomerPhone() : o.getReceiverPhone());
            }

            // Địa chỉ nhận/giao
            String street = o.getReceiverStreet();
            String areaName = "";
            if (da.getDeliveryArea() != null && da.getDeliveryArea().getName() != null) {
                areaName = da.getDeliveryArea().getName();
            } else if (o.getDeliveryArea() != null && o.getDeliveryArea().getName() != null) {
                areaName = o.getDeliveryArea().getName();
            }

            if (street != null && !street.isEmpty() && !areaName.isEmpty()) {
                res.setReceiverAddress(street + ", " + areaName);
            } else if (street != null && !street.isEmpty()) {
                res.setReceiverAddress(street);
            } else if (!areaName.isEmpty()) {
                res.setReceiverAddress(areaName);
            }
        }

        if (da.getDeliveryStaff() != null) {
            res.setShipperId(da.getDeliveryStaff().getId());
            res.setShipperName(da.getDeliveryStaff().getName());
            res.setShipperPhone(da.getDeliveryStaff().getPhoneNumber());
        }

        if (da.getDeliverySession() != null) {
            res.setSessionId(da.getDeliverySession().getId());
            res.setSessionName(da.getDeliverySession().getName());
        }

        if (da.getDeliveryArea() != null) {
            res.setDeliveryAreaId(da.getDeliveryArea().getId());
            res.setDeliveryAreaName(da.getDeliveryArea().getName());
        }

        // Lấy danh sách ảnh
        List<DeliveryImage> images = deliveryImageRepository.findByDeliveryAssignmentId(da.getId());
        if (images != null && !images.isEmpty()) {
            List<String> urls = images.stream().map(DeliveryImage::getImgUrl).collect(Collectors.toList());
            res.setImageUrls(urls);
        } else {
            res.setImageUrls(new ArrayList<>());
        }

        return res;
    }
}
