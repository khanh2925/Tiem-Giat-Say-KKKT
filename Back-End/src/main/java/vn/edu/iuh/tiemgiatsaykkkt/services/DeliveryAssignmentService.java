package vn.edu.iuh.tiemgiatsaykkkt.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.CreateAssignmentRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.DeliverConfirmRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.DeliveryFailRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.PickupConfirmRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.UpdateAssignmentRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.DeliveryAssignmentResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.*;
import vn.edu.iuh.tiemgiatsaykkkt.enums.DeliveryStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.PaymentStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.WorkStatus;
import vn.edu.iuh.tiemgiatsaykkkt.exceptions.ResourceNotFoundException;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.*;
import vn.edu.iuh.tiemgiatsaykkkt.services.PayOSService.DeliveryAction;
import vn.edu.iuh.tiemgiatsaykkkt.services.PayOSService.DeliveryCheckout;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DeliveryAssignmentService {

    private final DeliveryAssignmentRepository deliveryAssignmentRepository;
    private final DeliveryImageRepository deliveryImageRepository;
    private final OrderRepository orderRepository;
    private final EmployeeRepository employeeRepository;
    private final DeliverySessionRepository deliverySessionRepository;
    private final DeliveryAreaRepository deliveryAreaRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentMethodRepository paymentMethodRepository;
    private final PayOSService payOSService;
    private final OrderDetailRepository orderDetailRepository;
    private final vn.edu.iuh.tiemgiatsaykkkt.orderlog.OrderLogService orderLog;   // nhật ký đơn (MongoDB)

    @Transactional(readOnly = true)
    public List<DeliveryAssignmentResponse> findMyTasks(Long staffId, LocalDate date, Long sessionId, String assignmentType, DeliveryStatus status) {
        List<DeliveryAssignment> list = deliveryAssignmentRepository.findTasks(staffId, date, sessionId, assignmentType, status);
        return mapListToResponse(list);
    }

    @Transactional(readOnly = true)
    public List<DeliveryAssignmentResponse> findHistory(Long staffId, LocalDate fromDate, LocalDate toDate, Long sessionId, String assignmentType, DeliveryStatus status) {
        List<DeliveryAssignment> list = deliveryAssignmentRepository.findHistory(staffId, fromDate, toDate, sessionId, assignmentType, status);
        return mapListToResponse(list);
    }

    @Transactional(readOnly = true)
    public DeliveryAssignmentResponse findById(Long id) {
        return deliveryAssignmentRepository.findById(id).map(this::mapToResponse).orElse(null);
    }

    // ===================== THAO TÁC CỦA SHIPPER =====================

    @Transactional
    public DeliveryAssignmentResponse startTrip(Long id, Long staffId) {
        DeliveryAssignment a = shipperTask(id, staffId);
        requireStep(a, DeliveryStatus.ASSIGNED);
        if (a.getExpectedDeliveryDate() != null && a.getExpectedDeliveryDate().isAfter(LocalDate.now())) {
            throw new IllegalArgumentException("Chưa đến ngày hẹn (" + dayFmt(a.getExpectedDeliveryDate()) + "), chưa thể bắt đầu chuyến");
        }
        Order order = a.getOrder();

        if (isReturn(a)) {
            // Giao đồ: đồ phải đang nằm ở tiệm (giặt xong / vừa giao hụt) -> khách thấy "đang giao"
            requireOrder(order, "Đơn " + code(order) + " chưa giặt xong hoặc không còn ở tiệm, chưa đi giao được",
                    OrderStatus.READY_FOR_PICKUP, OrderStatus.FAILED);
            order.setStatus(OrderStatus.DELIVERING);
            orderRepository.save(order);
        } else {
            // Lấy đồ: đơn phải còn đang chờ ship tới lấy
            requireOrder(order, "Đơn " + code(order) + " không còn chờ lấy đồ", OrderStatus.PENDING);
        }

        a.setDeliveryStatus(DeliveryStatus.DELIVERING);
        orderLog.log(order.getId(), "TRIP", "Shipper" + shipperName(a) + (isReturn(a) ? " bắt đầu đi giao" : " bắt đầu đi lấy đồ"));
        return done(a, "Bắt đầu chuyến thành công");
    }

    @Transactional
    public DeliveryAssignmentResponse confirmPickup(Long id, Long staffId, PickupConfirmRequest request) {
        DeliveryAssignment a = shipperTask(id, staffId);
        if (isReturn(a)) throw new IllegalArgumentException("Đây là lượt giao đồ, hãy bấm \"Giao thành công\"");
        requireStep(a, DeliveryStatus.DELIVERING);
        Order order = a.getOrder();
        requireOrder(order, "Đơn " + code(order) + " không còn chờ lấy đồ", OrderStatus.PENDING);

        // Đồ về tiệm -> PENDING_PAYMENT (chờ tiệm cân, kiểm đồ, chốt giá - mục 6.1, 6.2)
        order.setReceivedDate(LocalDateTime.now());
        order.setStatus(OrderStatus.PENDING_PAYMENT);
        String line = "Shipper lấy đồ thành công, đồ đã về tiệm";
        if (request != null && request.getBagCount() != null) line += " (" + request.getBagCount() + " túi)";
        orderLog.log(order.getId(), "PICKUP", line + noteOf(request), data("bagCount", request == null ? null : request.getBagCount(), request));
        orderRepository.save(order);

        saveImage(a, request != null ? request.getImgUrl() : null);
        a.setDeliveryStatus(DeliveryStatus.DELIVERED);
        a.setDeliveredAt(LocalDateTime.now());
        deliveryAssignmentRepository.closeOpen(order.getId(), "PICKUP");
        return done(a, "Xác nhận lấy đồ thành công");
    }

    @Transactional
    public DeliveryAssignmentResponse confirmDeliver(Long id, Long staffId, DeliverConfirmRequest request) {
        DeliveryAssignment a = deliveringReturn(id, staffId);
        Order order = a.getOrder();
        Payment payment = paymentRepository.findByOrderId(order.getId());
        boolean paidBefore = order.isPaidInFull(payment);
        String warning = null;   // khách trả 2 lần (PayOS và cổng khác): báo luôn cho shipper
        if (order.getDeliveryPayosUrl() != null) {
            if (paidBefore) {
                DeliveryCheckout cancelled = payOSService.deliveryCheckout(order, payment, DeliveryAction.CANCEL);
                warning = cancelled != null ? cancelled.warning() : null;
            } else {
                throw new IllegalArgumentException("Hãy kiểm tra hoặc hủy mã PayOS đang mở trước khi xác nhận giao hàng");
            }
        }
        if (!paidBefore) {
            if (request == null || request.getPaymentMethod() != DeliverConfirmRequest.PaymentMethod.CASH
                    || !Boolean.TRUE.equals(request.getIsPaymentConfirmed())) {
                throw new IllegalArgumentException("Phải thu đủ tiền hoặc có xác nhận từ PayOS trước khi giao thành công");
            }
            saveCashPayment(order, payment);
        }
        order.setStatus(OrderStatus.COMPLETED);
        order.setReturnedDate(LocalDateTime.now());

        String line = paidBefore ? "Giao hàng thành công, đơn hoàn tất"
                : "Giao hàng thành công, đã thu tiền mặt, đơn hoàn tất";
        orderLog.log(order.getId(), "DELIVER", line + noteOf(request), data("paid", true, request));
        orderRepository.save(order);

        saveImage(a, request != null ? request.getImgUrl() : null);
        a.setDeliveryStatus(DeliveryStatus.DELIVERED);
        a.setDeliveredAt(LocalDateTime.now());
        deliveryAssignmentRepository.closeOpen(order.getId(), "RETURN");
        return done(a, warning != null ? "Xác nhận giao hàng thành công. " + warning : "Xác nhận giao hàng thành công");
    }

    @Transactional
    public DeliveryCheckout deliveryPayos(Long id, Long staffId, DeliveryAction action) {
        Order order = deliveringReturn(id, staffId).getOrder();
        return payOSService.deliveryCheckout(order, paymentRepository.findByOrderId(order.getId()), action);
    }

    private DeliveryAssignment deliveringReturn(Long id, Long staffId) {
        DeliveryAssignment a = shipperTask(id, staffId);
        if (!isReturn(a)) throw new IllegalArgumentException("Đây là lượt lấy đồ, hãy bấm \"Lấy thành công\"");
        requireStep(a, DeliveryStatus.DELIVERING);
        Order order = a.getOrder();
        requireOrder(order, "Đơn " + code(order) + " không ở trạng thái đang giao", OrderStatus.DELIVERING);
        return a;
    }

    @Transactional
    public DeliveryAssignmentResponse reportFailure(Long id, Long staffId, DeliveryFailRequest request) {
        DeliveryAssignment a = shipperTask(id, staffId);
        requireStep(a, DeliveryStatus.DELIVERING);
        Order order = a.getOrder();
        if (request == null || request.getReason() == null || request.getReason().isBlank()) {
            throw new IllegalArgumentException("Lý do không thành công không được để trống");
        }
        String reason = request.getReason().trim();
        String extra = request != null ? noteOf(request.getNote()) : "";
        java.util.Map<String, Object> info = data("reason", reason, null);

        if (isReturn(a)) {
            requireOrder(order, "Đơn " + code(order) + " không ở trạng thái đang giao", OrderStatus.DELIVERING);
            if (order.getDeliveryPayosUrl() != null) {
                payOSService.deliveryCheckout(order, paymentRepository.findByOrderId(order.getId()), DeliveryAction.CANCEL);
            }
            // Đếm các lần hụt TRƯỚC khi đánh dấu lượt này (nếu gán FAILED trước, Hibernate flush sẽ đếm luôn lượt hiện tại)
            long failCount = failedReturns(order) + 1;
            if (failCount >= 2) {
                // R11: hụt lần 2 -> thôi giao tận nhà, đồ để ở tiệm, khách tự tới quầy lấy
                order.setStatus(OrderStatus.READY_FOR_PICKUP);
                order.setReceiverStreet(null);
                if (order.isPaidInFull(paymentRepository.findByOrderId(order.getId()))) {
                    order.setIsDelivery(false);
                } else {
                    order.dropLeg(false);
                }
                orderLog.log(order.getId(), "FAIL", "Giao hụt lần 2: " + reason + extra + ". Thôi giao tận nhà, khách tự tới quầy lấy", with(info, "attempt", 2));
            } else {
                // Hụt lần 1: mang đồ về tiệm, giữ địa chỉ để hẹn giao lại
                order.setStatus(OrderStatus.FAILED);
                orderLog.log(order.getId(), "FAIL", "Giao hụt lần 1: " + reason + extra + ". Đồ mang về tiệm, chờ hẹn giao lại", with(info, "attempt", 1));
            }
        } else {
            // Lấy đồ thất bại: đơn vẫn chờ lấy, quay lại danh sách chưa phân công
            requireOrder(order, "Đơn " + code(order) + " không còn chờ lấy đồ", OrderStatus.PENDING);
            if (failedPickups(order) + 1 >= 2) {
                // R16: lấy hụt lần 2 -> tiệm hủy đơn (đồ vẫn ở nhà khách, chưa thu tiền), khách đặt lại khi tiện
                order.setStatus(OrderStatus.CANCELLED);
                orderLog.log(order.getId(), "FAIL", "Lấy đồ hụt lần 2: " + reason + extra + ". Tiệm hủy đơn, khách đặt lại khi tiện", with(info, "attempt", 2));
            } else {
                orderLog.log(order.getId(), "FAIL", "Lấy đồ hụt lần 1: " + reason + extra + ". Chờ tiệm hẹn ca khác", with(info, "attempt", 1));
            }
        }
        orderRepository.save(order);

        a.setDeliveryStatus(DeliveryStatus.FAILED);
        return done(a, "Báo cáo giao nhận không thành công đã được ghi nhận");
    }

    // ===================== PHÂN CÔNG (QUẢN LÝ) =====================

    @Transactional
    public DeliveryAssignmentResponse createAssignment(CreateAssignmentRequest request) {
        if (request == null || request.getOrderId() == null) {
            throw new IllegalArgumentException("Chưa chọn đơn hàng");
        }
        String type = request.getAssignmentType() == null ? "" : request.getAssignmentType().trim().toUpperCase();
        if (!type.equals("PICKUP") && !type.equals("RETURN")) {
            throw new IllegalArgumentException("Loại lượt chỉ được là PICKUP (lấy đồ) hoặc RETURN (giao đồ)");
        }
        Order order = orderRepository.findByIdForUpdate(request.getOrderId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đơn hàng #" + request.getOrderId()));
        OrderStatus st = order.getStatus();

        // Đơn đã kết thúc thì không cần giao nhận nữa
        if (st == OrderStatus.COMPLETED || st == OrderStatus.CANCELLED) {
            throw new IllegalArgumentException("Đơn " + code(order) + " đã hoàn tất hoặc đã hủy, không phân công được");
        }
        // Mỗi đơn chỉ có 1 lượt cùng loại đang mở
        if (deliveryAssignmentRepository.existsByOrderIdAndAssignmentTypeAndDeliveryStatusIn(order.getId(), type, OPEN)) {
            throw new IllegalArgumentException("Đơn " + code(order) + " đã có lượt " + (type.equals("PICKUP") ? "lấy" : "giao") + " đang chờ làm");
        }

        if (type.equals("PICKUP")) {
            // Lấy đồ: chỉ đơn hẹn lấy tận nhà, đang chờ lấy
            if (!Boolean.TRUE.equals(order.getIsPickup()) || st != OrderStatus.PENDING) {
                throw new IllegalArgumentException("Chỉ phân lượt lấy đồ cho đơn hẹn lấy tận nhà đang chờ lấy");
            }
        } else {
            // Giao đồ: đồ phải giặt xong (hoặc vừa giao hụt), còn giao tận nhà và chưa hụt 2 lần (R11)
            if (st != OrderStatus.READY_FOR_PICKUP && st != OrderStatus.FAILED) {
                throw new IllegalArgumentException("Chỉ phân lượt giao cho đơn đã giặt xong hoặc vừa giao hụt");
            }
            if (failedReturns(order) >= 2) {
                throw new IllegalArgumentException("Đơn " + code(order) + " đã giao hụt 2 lần, khách tự tới quầy lấy");
            }
            if (!order.homeDelivery() || order.getReceiverStreet() == null || order.getReceiverStreet().isBlank()) {
                throw new IllegalArgumentException("Đơn " + code(order) + " không có địa chỉ giao tận nhà, khách tự tới quầy lấy");
            }
        }

        LocalDate day = request.getExpectedDeliveryDate() != null ? request.getExpectedDeliveryDate() : LocalDate.now();
        DeliverySession session = validateDayAndSession(day, request.getDeliverySessionId());
        applyScheduleAndReschedule(order, type.equals("PICKUP"), day, session,
                Boolean.TRUE.equals(request.getConfirmedWithCustomer()), null, null);

        DeliveryAssignment a = new DeliveryAssignment();
        a.setOrder(order);
        a.setAssignmentType(type);
        a.setDeliveryStatus(DeliveryStatus.ASSIGNED);
        a.setExpectedDeliveryDate(day);
        a.setDeliveryStaff(activeShipper(request.getDeliveryStaffId()));
        a.setDeliverySession(session);
        a.setDeliveryArea(order.getDeliveryArea());

        // Phân giao lại sau lần hụt 1: đơn trở về "chờ giao"
        if (st == OrderStatus.FAILED) {
            order.setStatus(OrderStatus.READY_FOR_PICKUP);
            orderRepository.save(order);
        }
        orderLog.log(order.getId(), "ASSIGN", "Phân công shipper" + shipperName(a) + (type.equals("PICKUP") ? " lấy đồ" : " giao đồ")
                + " ngày " + dayFmt(day) + ", buổi " + a.getDeliverySession().getName(),
                java.util.Map.of("type", type, "date", day.toString(), "session", a.getDeliverySession().getName()));
        return mapToResponse(deliveryAssignmentRepository.save(a));
    }

    @Transactional
    public DeliveryAssignmentResponse updateAssignment(Long id, UpdateAssignmentRequest request) {
        DeliveryAssignment a = deliveryAssignmentRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy lượt phân công #" + id));
        if (a.getDeliveryStatus() != DeliveryStatus.ASSIGNED) {
            throw new IllegalArgumentException("Chỉ đổi lịch được cho lượt chưa bắt đầu đi");
        }
        Order order = a.getOrder();
        if (order == null) {
            throw new IllegalArgumentException("Lượt này không gắn với đơn nào");
        }
        order = orderRepository.findByIdForUpdate(order.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng"));
        if (order.getStatus() == OrderStatus.COMPLETED || order.getStatus() == OrderStatus.CANCELLED) {
            throw new IllegalArgumentException("Đơn " + code(order) + " đã hoàn tất hoặc đã hủy, không đổi lịch được");
        }

        LocalDate day = request.getExpectedDeliveryDate();
        DeliverySession session = validateDayAndSession(day, request.getDeliverySessionId());
        Employee newShipper = activeShipper(request.getDeliveryStaffId());
        Employee oldShipper = a.getDeliveryStaff();

        applyScheduleAndReschedule(order, !isReturn(a), day, session,
                Boolean.TRUE.equals(request.getConfirmedWithCustomer()),
                request.getNewReturnDate(), request.getNewReturnSessionId());

        a.setExpectedDeliveryDate(day);
        a.setDeliverySession(session);
        a.setDeliveryStaff(newShipper);

        if (oldShipper == null || !Objects.equals(oldShipper.getId(), newShipper.getId())) {
            orderLog.log(order.getId(), "ASSIGN",
                    "Đổi shipper " + (isReturn(a) ? "giao đồ" : "lấy đồ") + " sang " + newShipper.getName()
                            + " (ngày " + dayFmt(day) + ", buổi " + session.getName() + ")",
                    java.util.Map.of("type", a.getAssignmentType(), "date", day.toString(), "session", session.getName()));
        }
        return mapToResponse(deliveryAssignmentRepository.save(a));
    }

    @Transactional
    public void cancelAssignment(Long id) {
        DeliveryAssignment a = deliveryAssignmentRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy lượt phân công #" + id));
        if (a.getDeliveryStatus() != DeliveryStatus.ASSIGNED) {
            throw new IllegalArgumentException("Chỉ hủy được lượt chưa bắt đầu đi");
        }
        Order order = a.getOrder();
        if (order != null) {
            orderRepository.findByIdForUpdate(order.getId());
            orderLog.log(order.getId(), "UNASSIGN",
                    "Hủy phân công shipper" + shipperName(a) + (isReturn(a) ? " giao đồ" : " lấy đồ"),
                    java.util.Map.of("type", a.getAssignmentType() != null ? a.getAssignmentType() : "", "assignmentId", a.getId()));
        }
        deliveryAssignmentRepository.delete(a);
    }

    // ===================== HÀM PHỤ =====================

    private static final List<DeliveryStatus> OPEN = List.of(DeliveryStatus.ASSIGNED, DeliveryStatus.DELIVERING);

    // Lượt shipper thao tác: phải tồn tại, gắn với đơn và đúng người được phân
    private DeliveryAssignment shipperTask(Long id, Long staffId) {
        DeliveryAssignment a = deliveryAssignmentRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy lượt giao nhận #" + id));
        if (staffId != null && (a.getDeliveryStaff() == null || !a.getDeliveryStaff().getId().equals(staffId))) {
            throw new IllegalArgumentException("Lượt này không phải của bạn, không được thao tác");
        }
        if (a.getOrder() == null) throw new IllegalArgumentException("Lượt này không gắn với đơn nào");
        Order order = orderRepository.findByIdForUpdate(a.getOrder().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng"));
        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new IllegalArgumentException("Đơn " + code(order) + " đã bị hủy, không cần lấy/giao nữa");
        }
        return a;
    }

    // Lượt phải đúng bước: chưa đi thì chỉ "Bắt đầu", đang đi mới báo xong / không gặp; đã kết thúc thì thôi
    private void requireStep(DeliveryAssignment a, DeliveryStatus expected) {
        DeliveryStatus s = a.getDeliveryStatus();
        if (s == DeliveryStatus.DELIVERED || s == DeliveryStatus.FAILED) {
            throw new IllegalArgumentException("Lượt này đã kết thúc, không thao tác được nữa");
        }
        if (s != expected) {
            throw new IllegalArgumentException(expected == DeliveryStatus.ASSIGNED ? "Lượt này đã bắt đầu rồi" : "Hãy bấm \"Bắt đầu đi\" trước");
        }
    }

    // Đơn phải ở một trong các trạng thái cho phép
    private void requireOrder(Order order, String message, OrderStatus... allowed) {
        if (!Arrays.asList(allowed).contains(order.getStatus())) throw new IllegalArgumentException(message);
    }

    // Người nhận việc phải là shipper đang đi làm
    private Employee activeShipper(Long id) {
        if (id == null) throw new IllegalArgumentException("Chưa chọn shipper");
        Employee e = employeeRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy nhân viên #" + id));
        if (e.getRole() == null || !"SHIPPER".equalsIgnoreCase(e.getRole().getName())) {
            throw new IllegalArgumentException(e.getName() + " không phải shipper");
        }
        if (!Boolean.TRUE.equals(e.getActive()) || e.getWorkStatus() == WorkStatus.INACTIVE) {
            throw new IllegalArgumentException(e.getName() + " đã nghỉ làm, không phân việc được");
        }
        return e;
    }

    private static final int MIN_GAP = 2;

    private DeliverySession validateDayAndSession(LocalDate day, Long sessionId) {
        LocalDate today = LocalDate.now();
        if (day == null) throw new IllegalArgumentException("Chưa chọn ngày hẹn");
        if (day.isBefore(today)) throw new IllegalArgumentException("Ngày hẹn không được trước hôm nay");
        if (day.isAfter(today.plusDays(3))) {
            throw new IllegalArgumentException("Ngày phân công chỉ được trong 4 ngày tới (tối đa " + dayFmt(today.plusDays(3)) + ")");
        }
        DeliverySession session = activeSession(sessionId);
        if (day.equals(today) && !session.getEndTime().isAfter(LocalTime.now())) {
            throw new IllegalArgumentException("Buổi " + session.getName() + " hôm nay đã qua, chọn buổi hoặc ngày khác");
        }
        return session;
    }

    // Lượt đi khác lịch khách hẹn (đổi sớm hay muộn đều được) thì nhân viên phải xác nhận với khách trước.
    // Với lượt PICKUP, nếu buổi lấy mới cách buổi hẹn giao ít hơn MIN_GAP (2 buổi) thì tự tính lại buổi giao sớm nhất hợp lệ.
    // Luôn cập nhật lịch thực tế vào đơn hàng để khách, shipper và chatbot thấy đúng buổi.
    private void applyScheduleAndReschedule(Order order, boolean pickup, LocalDate day, DeliverySession session,
                                            boolean confirmed, LocalDate requestedReturnDate, Long requestedReturnSessionId) {
        LocalDate wantDay = pickup ? order.getPickupDate() : order.getReturnDate();
        DeliverySession wantSession = pickup ? order.getPickupSession() : order.getReturnSession();
        boolean hadSchedule = wantDay != null && wantSession != null;
        boolean scheduleChanged = hadSchedule && (!wantDay.equals(day) || !Objects.equals(wantSession.getId(), session.getId()));

        LocalDate nextReturnDay = null;
        DeliverySession nextReturnSession = null;
        String oldReturnText = null;

        if (pickup && order.getReturnDate() != null) {
            List<DeliverySession> allSessions = deliverySessionRepository.findAll().stream()
                    .sorted(Comparator.comparing(DeliverySession::getStartTime))
                    .toList();
            int pickupPos = indexOfSession(allSessions, session.getId());
            int returnPos = order.getReturnSession() != null ? indexOfSession(allSessions, order.getReturnSession().getId()) : -1;

            if (!allSessions.isEmpty() && pickupPos >= 0 && returnPos >= 0) {
                long pickupIdx = day.toEpochDay() * allSessions.size() + pickupPos;
                long returnIdx = order.getReturnDate().toEpochDay() * allSessions.size() + returnPos;

                // Tính buổi giao sớm nhất hợp lệ (>= pickupIdx + MIN_GAP)
                long minReturnIdx = pickupIdx + MIN_GAP;
                LocalDate earliestDay = null;
                DeliverySession earliestSession = null;
                LocalDate baseDay = LocalDate.ofEpochDay(Math.floorDiv(minReturnIdx, allSessions.size()));
                int startPos = (int) Math.floorMod(minReturnIdx, allSessions.size());
                for (int offset = 0; offset < allSessions.size() * 7; offset++) {
                    int idx = (startPos + offset) % allSessions.size();
                    LocalDate d = baseDay.plusDays((startPos + offset) / allSessions.size());
                    DeliverySession candidate = allSessions.get(idx);
                    if (Boolean.TRUE.equals(candidate.getIsActive())) {
                        earliestDay = d;
                        earliestSession = candidate;
                        break;
                    }
                }

                if (requestedReturnDate != null && requestedReturnSessionId != null) {
                    DeliverySession chosenReturn = activeSession(requestedReturnSessionId);
                    int chosenPos = indexOfSession(allSessions, chosenReturn.getId());
                    long chosenIdx = requestedReturnDate.toEpochDay() * allSessions.size() + chosenPos;
                    if (chosenPos < 0 || chosenIdx - pickupIdx < MIN_GAP) {
                        throw new IllegalArgumentException("Buổi giao mới phải cách buổi lấy đồ ít nhất " + MIN_GAP + " buổi");
                    }
                    LocalDate maxAllowed = LocalDate.now().plusDays(3);
                    if (earliestDay != null && earliestDay.isAfter(maxAllowed)) maxAllowed = earliestDay;
                    if (requestedReturnDate.isAfter(maxAllowed)) {
                        throw new IllegalArgumentException("Ngày giao mới không được quá " + dayFmt(maxAllowed));
                    }
                    boolean returnChanged = !requestedReturnDate.equals(order.getReturnDate())
                            || order.getReturnSession() == null
                            || !Objects.equals(order.getReturnSession().getId(), chosenReturn.getId());
                    if (returnChanged) {
                        oldReturnText = slot(order.getReturnSession(), order.getReturnDate());
                        if (!confirmed) {
                            throw new IllegalArgumentException("Đơn " + code(order) + ": hãy xác nhận với khách trước khi dời hẹn giao sang "
                                    + slot(chosenReturn, requestedReturnDate));
                        }
                        nextReturnDay = requestedReturnDate;
                        nextReturnSession = chosenReturn;
                    }
                } else if (returnIdx - pickupIdx < MIN_GAP) {
                    if (earliestDay == null) {
                        throw new IllegalArgumentException("Không còn buổi giao nào đang hoạt động để dời lịch giao");
                    }
                    oldReturnText = slot(order.getReturnSession(), order.getReturnDate());
                    if (!confirmed) {
                        throw new IllegalArgumentException("Đơn " + code(order) + ": đổi lịch lấy sang " + slot(session, day)
                                + " không đủ " + MIN_GAP + " buổi để giặt trước hẹn giao (" + oldReturnText
                                + "). Hãy xác nhận với khách để dời hẹn giao sang " + slot(earliestSession, earliestDay));
                    }
                    nextReturnDay = earliestDay;
                    nextReturnSession = earliestSession;
                }
            } else {
                // Dự phòng khi không có danh sách đầy đủ các buổi
                if (day.isAfter(order.getReturnDate())) {
                    throw new IllegalArgumentException("Ngày lấy đồ không được sau ngày hẹn giao (" + dayFmt(order.getReturnDate()) + ")");
                }
                if (day.equals(order.getReturnDate()) && order.getReturnSession() != null
                        && !session.getStartTime().isBefore(order.getReturnSession().getStartTime())) {
                    throw new IllegalArgumentException("Buổi lấy đồ phải trước buổi hẹn giao (" + order.getReturnSession().getName() + ")");
                }
            }
        }

        if (scheduleChanged && !confirmed) {
            String from = slot(wantSession, wantDay), to = slot(session, day);
            throw new IllegalArgumentException("Đơn " + code(order) + ": khách hẹn " + from + " nhưng lượt đi " + to
                    + ". Hãy xác nhận với khách trước khi phân công");
        }

        boolean needSave = false;
        if (pickup) {
            if (!Objects.equals(order.getPickupDate(), day) || order.getPickupSession() == null
                    || !Objects.equals(order.getPickupSession().getId(), session.getId())) {
                order.setPickupDate(day);
                order.setPickupSession(session);
                needSave = true;
            }
            if (nextReturnDay != null && nextReturnSession != null) {
                order.setReturnDate(nextReturnDay);
                order.setReturnSession(nextReturnSession);
                needSave = true;
            }
        } else {
            if (!Objects.equals(order.getReturnDate(), day) || order.getReturnSession() == null
                    || !Objects.equals(order.getReturnSession().getId(), session.getId())) {
                order.setReturnDate(day);
                order.setReturnSession(session);
                needSave = true;
            }
        }

        if (needSave) {
            orderRepository.save(order);
        }

        if (scheduleChanged || nextReturnDay != null) {
            String from = hadSchedule ? slot(wantSession, wantDay) : "chưa hẹn";
            String to = slot(session, day);
            String msg = "Đổi lịch " + (pickup ? "lấy đồ" : "giao đồ") + " từ " + from + " sang " + to + " (đã xác nhận với khách)";
            java.util.Map<String, Object> meta = new java.util.HashMap<>();
            meta.put("from", from);
            meta.put("to", to);
            if (nextReturnDay != null && nextReturnSession != null) {
                String newReturnText = slot(nextReturnSession, nextReturnDay);
                msg += "; lịch giao tự dời từ " + oldReturnText + " sang " + newReturnText + " (đủ " + MIN_GAP + " buổi giặt)";
                meta.put("returnFrom", oldReturnText);
                meta.put("returnTo", newReturnText);
            }
            orderLog.log(order.getId(), "RESCHEDULE", msg, meta);
        }
    }

    private int indexOfSession(List<DeliverySession> sessions, Long id) {
        if (id == null) return -1;
        for (int i = 0; i < sessions.size(); i++) {
            if (Objects.equals(sessions.get(i).getId(), id)) return i;
        }
        return -1;
    }

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private String dayFmt(LocalDate d) {
        return d.format(DATE_FMT);
    }

    private String slot(DeliverySession s, LocalDate d) {
        return s.getName() + " " + dayFmt(d);
    }

    // Buổi giao phải tồn tại và đang dùng
    private DeliverySession activeSession(Long id) {
        if (id == null) throw new IllegalArgumentException("Chưa chọn buổi giao");
        DeliverySession s = deliverySessionRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy buổi giao #" + id));
        if (!Boolean.TRUE.equals(s.getIsActive())) throw new IllegalArgumentException("Buổi " + s.getName() + " đang tạm ngưng");
        return s;
    }

    // Ghi nhận khách chuyển khoản khi ship giao đồ
    private void saveCashPayment(Order order, Payment payment) {
        if (order.getTotalPrice() == null || order.getTotalPrice() < 0) {
            throw new IllegalArgumentException("Đơn hàng chưa có tổng tiền hợp lệ");
        }
        if (payment != null && payment.getStatus() == PaymentStatus.SUCCESS) {
            throw new IllegalArgumentException("Số tiền đã thu không khớp với đơn hàng. Hãy báo quản lý kiểm tra.");
        }
        PaymentMethod cash = paymentMethodRepository.findById(PaymentService.CASH_ID)
                .or(() -> paymentMethodRepository.findFirstByNameIgnoreCase("Tiền mặt"))
                .filter(method -> Boolean.TRUE.equals(method.getIsActive()))
                .orElseThrow(() -> new IllegalArgumentException("Phương thức tiền mặt chưa được bật"));
        if (payment == null) {
            payment = new Payment();
            payment.setOrder(order);
        }
        payment.setPaymentMethod(cash);
        payment.setAmount(order.getTotalPrice());
        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setPaymentDate(LocalDateTime.now());
        payment.setTransactionId(null);
        order.setPayment(paymentRepository.save(payment));
    }

    private void saveImage(DeliveryAssignment a, String url) {
        if (url == null || url.isBlank()) return;
        DeliveryImage image = new DeliveryImage();
        image.setImgUrl(url.trim());
        image.setDeliveryAssignment(a);
        deliveryImageRepository.save(image);
    }

    private DeliveryAssignmentResponse done(DeliveryAssignment a, String message) {
        DeliveryAssignmentResponse res = mapToResponse(deliveryAssignmentRepository.save(a));
        res.setMessage(message);
        return res;
    }

    private long failedPickups(Order order) {
        return deliveryAssignmentRepository.countByOrderIdAndAssignmentTypeAndDeliveryStatus(order.getId(), "PICKUP", DeliveryStatus.FAILED);
    }

    private long failedReturns(Order order) {
        return deliveryAssignmentRepository.countByOrderIdAndAssignmentTypeAndDeliveryStatus(order.getId(), "RETURN", DeliveryStatus.FAILED);
    }

    private boolean isReturn(DeliveryAssignment a) { return "RETURN".equalsIgnoreCase(a.getAssignmentType()); }

    // Ghi chú shipper nhập kèm thao tác -> nối vào câu nhật ký
    private String noteOf(String note) { return note == null || note.isBlank() ? "" : ". Ghi chú: " + note.trim(); }
    private String noteOf(Object request) {
        String n = request instanceof PickupConfirmRequest p ? p.getNote() : request instanceof DeliverConfirmRequest d ? d.getNote() : null;
        return noteOf(n);
    }
    private String shipperName(DeliveryAssignment a) {
        return a.getDeliveryStaff() == null ? "" : " " + a.getDeliveryStaff().getName();
    }
    // Trường riêng của dòng nhật ký (bỏ qua giá trị null vì Map.of không nhận null)
    private java.util.Map<String, Object> data(String key, Object value, Object request) {
        java.util.Map<String, Object> m = new java.util.HashMap<>();
        if (value != null) m.put(key, value);
        String n = request instanceof PickupConfirmRequest p ? p.getNote() : request instanceof DeliverConfirmRequest d ? d.getNote() : null;
        if (n != null && !n.isBlank()) m.put("note", n.trim());
        return m;
    }
    private java.util.Map<String, Object> with(java.util.Map<String, Object> m, String key, Object value) {
        java.util.Map<String, Object> c = new java.util.HashMap<>(m); c.put(key, value); return c;
    }


    private String code(Order o) { return String.format("DH-%04d", o.getId()); }

    private List<DeliveryAssignmentResponse> mapListToResponse(List<DeliveryAssignment> assignments) {
        if (assignments.isEmpty()) {
            return List.of();
        }
        List<Long> orderIds = assignments.stream().map(DeliveryAssignment::getOrder)
                .filter(Objects::nonNull).map(Order::getId).distinct().toList();
        Map<Long, List<OrderDetail>> detailsByOrder = orderIds.isEmpty() ? Map.of()
                : orderDetailRepository.findByOrderIdIn(orderIds).stream()
                        .collect(Collectors.groupingBy(detail -> detail.getOrder().getId()));
        List<Long> assignmentIds = assignments.stream().map(DeliveryAssignment::getId).toList();
        Map<Long, List<DeliveryImage>> imagesByAssignment = deliveryImageRepository.findByDeliveryAssignmentIdIn(assignmentIds)
                .stream().collect(Collectors.groupingBy(image -> image.getDeliveryAssignment().getId()));

        return assignments.stream()
                .map(assignment -> {
                    List<OrderDetail> details = assignment.getOrder() == null ? List.of()
                            : detailsByOrder.getOrDefault(assignment.getOrder().getId(), List.of());
                    return mapToResponse(assignment, details, imagesByAssignment.getOrDefault(assignment.getId(), List.of()));
                })
                .toList();
    }

    private DeliveryAssignmentResponse mapToResponse(DeliveryAssignment da) {
        List<OrderDetail> details = da.getOrder() == null ? List.of()
                : orderDetailRepository.findByOrderId(da.getOrder().getId());
        return mapToResponse(da, details, deliveryImageRepository.findByDeliveryAssignmentId(da.getId()));
    }

    private DeliveryAssignmentResponse mapToResponse(DeliveryAssignment da, List<OrderDetail> details, List<DeliveryImage> images) {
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
            res.setPaymentReceived(o.isPaidInFull(o.getPayment()));
            res.setPayosPending(o.getDeliveryPayosUrl() != null);
            res.setOrderNote(o.getNote());
            // Đồ trong đơn, vd "Giặt sấy thường × 7 KG": shipper biết trước mình đi lấy/giao những gì
            res.setItems(details.stream()
                    .map(d -> d.getService().getName() + " × " + new java.text.DecimalFormat("0.#").format(d.getQuantity())
                            + ("KG".equals(d.getService().getUnit()) ? " kg" : " món"))
                    .collect(Collectors.toList()));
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
        if (images != null && !images.isEmpty()) {
            List<String> urls = images.stream().map(DeliveryImage::getImgUrl).collect(Collectors.toList());
            res.setImageUrls(urls);
        } else {
            res.setImageUrls(new ArrayList<>());
        }

        return res;
    }
}
