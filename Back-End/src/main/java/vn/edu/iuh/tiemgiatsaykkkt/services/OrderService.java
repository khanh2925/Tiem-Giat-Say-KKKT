package vn.edu.iuh.tiemgiatsaykkkt.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.OrderImageRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.OrderItemRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.OrderRequest;
import vn.edu.iuh.tiemgiatsaykkkt.exceptions.ResourceNotFoundException;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.OrderImageResponse;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.OrderItemResponse;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.OrderResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Address;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Cart;
import vn.edu.iuh.tiemgiatsaykkkt.entities.CartDetail;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Customer;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliveryArea;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliveryAssignment;
import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliverySession;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Employee;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.entities.OrderDetail;
import vn.edu.iuh.tiemgiatsaykkkt.entities.OrderImage;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Payment;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Promotion;
import vn.edu.iuh.tiemgiatsaykkkt.tracking.EventType;
import vn.edu.iuh.tiemgiatsaykkkt.enums.DeliveryStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.ImageStage;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.enums.PaymentStatus;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.*;
import vn.edu.iuh.tiemgiatsaykkkt.tracking.UserEventService;
import vn.edu.iuh.tiemgiatsaykkkt.orderlog.OrderLogService;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepository;
    private final OrderDetailRepository orderDetailRepository;
    private final OrderImageRepository orderImageRepository;
    private final PaymentRepository paymentRepository;
    private final ServiceRepository serviceRepository;
    private final CustomerRepository customerRepository;
    private final EmployeeRepository employeeRepository;
    private final DeliveryAreaRepository deliveryAreaRepository;
    private final PromotionRepository promotionRepository;
    private final DeliveryAssignmentRepository deliveryAssignmentRepository;
    private final DeliverySessionRepository deliverySessionRepository;
    private final AddressRepository addressRepository;
    private final CartRepository cartRepository;
    private final CartDetailRepository cartDetailRepository;
    private final UserEventService userEventService;   // user tracking (phần Thanh)
    private final OrderLogService orderLog;            // nhật ký đơn (MongoDB)

    // ===================== XEM ĐƠN =====================
    // readOnly transaction: toResponse() đọc orderDetails, images (lazy). Chatbot gọi các hàm này từ luồng riêng,
    // không có session của request (open-in-view) nên phải tự mở transaction, không thì LazyInitializationException

    @Transactional(readOnly = true)
    public List<OrderResponse> findAll() {
        return toResponseList(orderRepository.findAll());
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> findByStatus(OrderStatus status) {
        return toResponseList(orderRepository.findByStatus(status));
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> findByCustomer(Long customerId) {
        return toResponseList(orderRepository.findByCustomerId(customerId));
    }

    @Transactional(readOnly = true)
    public OrderResponse findById(Long id) {
        Order order = orderRepository.findById(id).orElse(null);
        if (order == null) {
            return null;
        }
        return toResponse(order);
    }

    // Tra cứu đơn không cần đăng nhập: đúng mã đơn VÀ đúng SĐT khách / người nhận mới trả về.
    // Sai một trong hai đều báo cùng một câu (không để lộ là mã đơn có tồn tại)
    @Transactional(readOnly = true)
    // Tra cứu công khai bằng mã đơn + SĐT. Ai biết 2 thứ này cũng xem được, nên chỉ trả tiến độ đơn và bản đã che;
    // chủ đơn đang đăng nhập (viewerCustomerId trùng chủ đơn) thì xem đầy đủ
    public OrderResponse lookup(Long id, String phone, Long viewerCustomerId) {
        String p = phone == null ? "" : phone.replaceAll("\\D", "");
        Order order = orderRepository.findById(id).orElse(null);
        boolean ok = order != null && !p.isEmpty() && java.util.stream.Stream.of(order.getCustomerPhone(), order.getReceiverPhone())
                .anyMatch(x -> x != null && x.replaceAll("\\D", "").equals(p));
        if (!ok) throw new ResourceNotFoundException("Không tìm thấy đơn khớp mã và số điện thoại này.");
        OrderResponse r = toResponse(order);
        return viewerCustomerId != null && viewerCustomerId.equals(r.getCustomerId()) ? r : masked(r);
    }

    // Che thông tin nhạy cảm: giữ trạng thái, ngày, tên dịch vụ + số lượng, cách gửi/nhận; tên chỉ còn chữ đầu mỗi từ
    static OrderResponse masked(OrderResponse r) {
        r.setMasked(true);
        r.setCustomerName(maskName(r.getCustomerName()));
        r.setReceiverName(null); r.setCustomerPhone(null); r.setReceiverPhone(null); r.setReceiverStreet(null);
        r.setCustomerId(null); r.setReceivingStaffName(null); r.setPickupShipper(null); r.setReturnShipper(null); r.setNote(null); r.setImages(List.of());
        r.setTotalPrice(0); r.setShippingFee(0); r.setDiscountAmount(0); r.setPromotionId(null); r.setPromotionName(null);
        if (r.getItems() != null) r.getItems().forEach(i -> { i.setUnitPrice(0); i.setSubtotal(0); i.setItemCondition(null); });
        return r;
    }

    // "Nguyễn Văn An" -> "N*** V** An": giữ chữ đầu mỗi từ và nguyên tên gọi (từ cuối)
    static String maskName(String name) {
        if (name == null || name.isBlank()) return null;
        String[] words = name.trim().split("\\s+");
        StringBuilder sb = new StringBuilder();
        for (int k = 0; k < words.length; k++) {
            String w = words[k];
            sb.append(k > 0 ? " " : "").append(k == words.length - 1 && words.length > 1 ? w : w.charAt(0) + "*".repeat(Math.max(1, w.length() - 1)));
        }
        return sb.toString();
    }

    // ===================== TẠO ĐƠN =====================

    // Khách đặt online: bắt buộc có tài khoản, đơn chờ cửa hàng tiếp nhận đồ
    @Transactional
    public OrderResponse createOnlineOrder(OrderRequest request) {
        if (request.getCustomerId() == null) {
            throw new IllegalArgumentException("Đặt hàng online phải có customerId");
        }
        // Tài khoản bị khóa thì không đặt đơn online được (kể cả khi còn phiên đăng nhập cũ)
        if (customerRepository.findById(request.getCustomerId()).map(c -> Boolean.FALSE.equals(c.getActive())).orElse(false)) {
            throw new IllegalArgumentException("Tài khoản đã bị khóa, không đặt đơn được. Liên hệ tiệm để mở lại.");
        }
        if (request.getPickupDate() == null || request.getPickupSessionId() == null) {
            throw new IllegalArgumentException("Chọn ngày và buổi lấy đồ (hoặc buổi mang đồ tới tiệm)");
        }
        // T7: Đơn online luôn khoá giỏ khi đọc và xoá giỏ trong cùng transaction để bắn 2 request song song không tạo 2 đơn trùng
        Cart cart = cartRepository.findWithLockByCustomerId(request.getCustomerId()).orElse(null);
        List<CartDetail> cartDetails = cart == null ? List.of() : cartDetailRepository.findByCartId(cart.getId());
        if (cartDetails.isEmpty()) {
            throw new IllegalArgumentException("Giỏ dịch vụ đang trống, không thể đặt đơn");
        }
        List<OrderItemRequest> items = cartDetails.stream().map(cd -> {
            OrderItemRequest i = new OrderItemRequest();
            i.setServiceId(cd.getService().getId());
            i.setQuantity(cd.getQuantity());
            return i;
        }).toList();
        Order order = buildOrder(request, true);
        order.setStatus(OrderStatus.PENDING);
        OrderResponse r = saveOrder(order, items);
        cartDetailRepository.deleteAll(cartDetails);
        orderLog.log(r.getId(), "CREATED", "Khách đặt lịch online", Map.of("total", r.getTotalPrice()));
        return r;
    }

    // Nhân viên tạo tại quầy: đã tiếp nhận đồ ngay lúc tạo
    @Transactional
    public OrderResponse createCounterOrder(OrderRequest request) {
        if (request.getReceivingStaffId() == null) {
            throw new IllegalArgumentException("Tạo đơn tại quầy phải có receivingStaffId");
        }
        Employee staff = employeeRepository.findById(request.getReceivingStaffId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy nhân viên id = " + request.getReceivingStaffId()));

        // T12: Đơn tạo tại quầy là khách mang đồ trực tiếp, không có chiều shipper lấy đồ
        request.setIsPickup(false);
        request.setPickupDate(null);
        request.setPickupSessionId(null);

        Order order = buildOrder(request, false);
        order.setReceivingStaff(staff);
        order.setReceivedDate(LocalDateTime.now());
        order.setStatus(OrderStatus.PENDING_PAYMENT);
        OrderResponse r = saveOrder(order, request.getItems());
        orderLog.log(r.getId(), "CREATED", "Tạo đơn tại quầy, đã nhận đồ", Map.of("total", r.getTotalPrice()));
        return r;
    }

    // ===================== ĐỔI TRẠNG THÁI =====================

    // Bước được phép đi tới từ mỗi trạng thái: đơn đi từng bước, không lùi, không nhảy cóc.
    // DELIVERING / SHIPPED do shipper tự chuyển (DeliveryAssignmentService), không đổi tay qua đây.
    // PENDING -> PROCESSING: màn Kiểm đồ nhận và kiểm xong trong một lần.
    private static final Map<OrderStatus, Set<OrderStatus>> NEXT = Map.of(
            OrderStatus.PENDING, Set.of(OrderStatus.PENDING_PAYMENT, OrderStatus.PROCESSING, OrderStatus.CANCELLED),
            OrderStatus.PENDING_PAYMENT, Set.of(OrderStatus.PROCESSING, OrderStatus.CANCELLED),
            OrderStatus.PROCESSING, Set.of(OrderStatus.READY_FOR_PICKUP),
            OrderStatus.READY_FOR_PICKUP, Set.of(OrderStatus.COMPLETED),
            OrderStatus.SHIPPED, Set.of(OrderStatus.COMPLETED),
            OrderStatus.FAILED, Set.of(OrderStatus.READY_FOR_PICKUP));

    // R15: đồ giặt xong tiệm giữ tối đa 30 ngày; quá hạn thì nhân viên gọi khách tới lấy
    public static final int HOLD_DAYS = 30;

    public OrderResponse updateStatus(Long id, OrderStatus status) {
        return updateStatus(id, status, null);
    }

    // staffId: nhân viên quầy đang bấm. Đơn online chưa có người tiếp nhận thì ghi người nhận đồ / kiểm đồ
    @Transactional
    public OrderResponse updateStatus(Long id, OrderStatus status, Long staffId) {
        Order order = orderRepository.findById(id).orElse(null);
        if (order == null) {
            return null;
        }
        // R17: đã bắt đầu giặt thì không hủy được, khách nhận lại đồ và trả tiền dịch vụ đã làm
        if (status == OrderStatus.CANCELLED && order.getStatus() != OrderStatus.PENDING && order.getStatus() != OrderStatus.PENDING_PAYMENT
                && order.getStatus() != OrderStatus.CANCELLED) {
            throw new IllegalArgumentException("Đồ đã giặt, không hủy được đơn. Khách nhận lại đồ và thanh toán.");
        }
        if (!NEXT.getOrDefault(order.getStatus(), Set.of()).contains(status)) {
            throw new IllegalArgumentException("Đơn không chuyển sang bước này được: đơn đi từng bước theo quy trình. Tải lại trang để xem trạng thái mới nhất.");
        }

        // Thu tiền khi khách nhận lại đồ (R9): chưa thu thì chưa hoàn tất; đã thu thì không hủy
        Payment payment = paymentRepository.findByOrderId(order.getId());
        boolean paid = payment != null && payment.getStatus() == PaymentStatus.SUCCESS;
        if (status == OrderStatus.COMPLETED && !paid) {
            throw new IllegalArgumentException("Đơn chưa thu tiền. Thu tiền xong đơn sẽ tự hoàn tất.");
        }
        if (status == OrderStatus.CANCELLED && paid) {
            throw new IllegalArgumentException("Đơn hàng đã thanh toán, không thể hủy");
        }

        // Tiệm nhận đồ tại quầy khi đơn còn chờ lấy: khách đã tự mang tới -> đóng lượt shipper lấy, bỏ phí chiều lấy
        if (order.getStatus() == OrderStatus.PENDING && status != OrderStatus.CANCELLED) {
            orderLog.logClosedTrips(order.getId(), deliveryAssignmentRepository.closeOpen(order.getId(), "PICKUP"), "khách đã tự mang đồ tới tiệm");
            if (Boolean.TRUE.equals(order.getIsPickup())) {
                double leg = order.dropLeg(true);
                orderLog.log(order.getId(), "FEE", "Khách tự mang đồ tới tiệm, bỏ phí chiều lấy " + money(leg), Map.of("amount", leg));
            }
        }

        OrderStatus from = order.getStatus();
        order.setStatus(status);
        orderLog.log(order.getId(), "STATUS", OrderLogService.STATUS_LABEL.get(from) + " → " + OrderLogService.STATUS_LABEL.get(status),
                Map.of("from", from.name(), "to", status.name()));
        if ((status == OrderStatus.PENDING_PAYMENT || status == OrderStatus.PROCESSING) && order.getReceivedDate() == null) {
            order.setReceivedDate(LocalDateTime.now());
        }
        if ((status == OrderStatus.PENDING_PAYMENT || status == OrderStatus.PROCESSING) && order.getReceivingStaff() == null && staffId != null) {
            employeeRepository.findById(staffId).ifPresent(order::setReceivingStaff);
        }
        if (status == OrderStatus.COMPLETED && order.getReturnedDate() == null) {
            order.setReturnedDate(LocalDateTime.now());
        }
        if (status == OrderStatus.READY_FOR_PICKUP && order.getReadyDate() == null) {
            order.setReadyDate(LocalDateTime.now());   // R15: bắt đầu tính ngày giữ đồ
        }
        // Hủy đơn thì đóng các chuyến lấy/giao còn mở để shipper không đi nữa
        if (status == OrderStatus.CANCELLED) {
            orderLog.logClosedTrips(order.getId(), deliveryAssignmentRepository.closeOpen(order.getId(), null), "đơn đã bị hủy");
        }
        return toResponse(orderRepository.save(order));
    }

    // ===================== TIẾP NHẬN ĐỒ =====================
    // Lúc nhận đồ, nhân viên phân loại, chụp hình, ghi chú tình trạng, cân/đếm thực tế.
    // Thêm hoặc xoá dịch vụ chỉ làm SAU KHI đã gọi điện xác nhận với khách.

    // Thêm 1 dịch vụ vào đơn (vd: áo có vết bẩn, khách đồng ý thêm dịch vụ giặt tay)
    @Transactional
    public OrderResponse addDetail(Long orderId, OrderItemRequest item) {
        Order order = orderRepository.findById(orderId).orElse(null);
        if (order == null) {
            return null;
        }
        checkEditable(order);

        vn.edu.iuh.tiemgiatsaykkkt.entities.Service service = findActiveService(item.getServiceId());
        QuantityRule.check(service, item.getQuantity());
        // T13: Nếu đơn đã có dòng cùng serviceId thì cộng dồn số lượng vào dòng cũ (vẫn kiểm qua QuantityRule)
        OrderDetail existing = orderDetailRepository.findByOrderId(orderId).stream()
                .filter(d -> d.getService() != null && service.getId().equals(d.getService().getId()))
                .findFirst()
                .orElse(null);
        if (existing != null) {
            double mergedQty = Math.round((existing.getQuantity() + item.getQuantity()) * 10.0) / 10.0;
            QuantityRule.check(service, mergedQty);
            existing.setQuantity(mergedQty);
            if (item.getItemCondition() != null && !item.getItemCondition().isBlank()) {
                String oldCond = existing.getItemCondition();
                existing.setItemCondition(oldCond == null || oldCond.isBlank()
                        ? item.getItemCondition().trim()
                        : oldCond.trim() + "; " + item.getItemCondition().trim());
            }
            orderDetailRepository.save(existing);
            orderLog.log(order.getId(), "DETAIL",
                    "Cộng thêm dịch vụ " + service.getName() + " (tổng " + num(mergedQty) + ", đã xác nhận với khách)",
                    Map.of("service", service.getName(), "added", item.getQuantity(), "quantity", mergedQty));
            return recalculate(order);
        }

        OrderDetail detail = new OrderDetail();
        detail.setOrder(order);
        detail.setService(service);
        detail.setQuantity(item.getQuantity());
        detail.setUnitPrice(service.getPrice());
        detail.setItemCondition(item.getItemCondition());
        orderDetailRepository.save(detail);

        orderLog.log(order.getId(), "DETAIL", "Thêm dịch vụ " + service.getName() + " (đã xác nhận với khách)",
                Map.of("service", service.getName(), "quantity", item.getQuantity()));
        return recalculate(order);
    }

    // Sửa số lượng thực tế (sau khi cân/đếm) và ghi chú tình trạng của 1 dòng
    @Transactional
    public OrderResponse updateDetail(Long orderId, Long detailId, OrderItemRequest item) {
        OrderDetail detail = findDetailOfOrder(orderId, detailId);
        if (detail == null) {
            return null;
        }
        Order order = detail.getOrder();
        checkEditable(order);

        QuantityRule.check(detail.getService(), item.getQuantity());
        double old = detail.getQuantity();
        detail.setQuantity(item.getQuantity());
        if (item.getItemCondition() != null) {
            detail.setItemCondition(item.getItemCondition());
        }
        orderDetailRepository.save(detail);
        if (old != item.getQuantity()) {
            orderLog.log(order.getId(), "DETAIL", "Cân/đếm lại " + detail.getService().getName() + ": " + num(old) + " → " + num(item.getQuantity()),
                    Map.of("service", detail.getService().getName(), "from", old, "to", item.getQuantity()));
        }
        return recalculate(order);
    }

    // Xoá 1 dịch vụ khỏi đơn (khách đồng ý bỏ)
    @Transactional
    public OrderResponse removeDetail(Long orderId, Long detailId) {
        OrderDetail detail = findDetailOfOrder(orderId, detailId);
        if (detail == null) {
            return null;
        }
        Order order = detail.getOrder();
        checkEditable(order);

        if (orderDetailRepository.findByOrderId(orderId).size() <= 1) {
            throw new IllegalArgumentException("Đơn hàng phải còn ít nhất 1 dịch vụ");
        }
        String serviceName = detail.getService().getName();
        orderDetailRepository.delete(detail);

        orderLog.log(order.getId(), "DETAIL", "Bỏ dịch vụ " + serviceName + " (đã xác nhận với khách)", Map.of("service", serviceName));
        return recalculate(order);
    }

    // Lưu ảnh chụp đồ lúc tiếp nhận
    @Transactional
    public OrderResponse addImage(Long orderId, OrderImageRequest request) {
        Order order = orderRepository.findById(orderId).orElse(null);
        if (order == null) {
            return null;
        }
        ImageStage stage = photoStage(order);
        if (stage == null) {
            throw new IllegalArgumentException("Chỉ chụp ảnh lúc kiểm đồ hoặc lúc đóng gói sau khi giặt xong");
        }
        if (request.getImgUrl() == null || request.getImgUrl().isBlank()) {
            throw new IllegalArgumentException("Ảnh phải có imgUrl");
        }
        OrderImage image = new OrderImage();
        image.setOrder(order);
        image.setImgUrl(request.getImgUrl());
        image.setNote(request.getNote());
        image.setCreatedAt(LocalDateTime.now());
        image.setStage(stage);
        orderImageRepository.save(image);
        orderLog.log(order.getId(), "IMAGE", (stage == ImageStage.PACKED ? "Chụp ảnh đóng gói" : "Chụp ảnh đồ") + (request.getNote() == null || request.getNote().isBlank() ? "" : ": " + request.getNote().trim()));
        return toResponse(order);
    }

    // Xoá ảnh chụp nhầm
    @Transactional
    public OrderResponse removeImage(Long orderId, Long imageId) {
        OrderImage image = orderImageRepository.findById(imageId).orElse(null);
        if (image == null || !image.getOrder().getId().equals(orderId)) {
            return null;
        }
        Order order = image.getOrder();
        if (photoStage(order) != stageOf(image)) {
            throw new IllegalArgumentException("Ảnh này đã chốt theo đơn, không xóa được");
        }
        orderImageRepository.delete(image);
        orderLog.log(order.getId(), "IMAGE", (stageOf(image) == ImageStage.PACKED ? "Xóa ảnh đóng gói" : "Xóa ảnh tiếp nhận") + (image.getNote() == null || image.getNote().isBlank() ? "" : ": " + image.getNote().trim()));
        return toResponse(order);
    }

    // ===================== HÀM PHỤ =====================

    // Chỉ sửa dịch vụ lúc kiểm đồ (đồ đã về tiệm, chưa chốt) và chưa thanh toán
    private void checkEditable(Order order) {
        if (order.getStatus() != OrderStatus.PENDING_PAYMENT) {
            String label = OrderLogService.STATUS_LABEL.getOrDefault(order.getStatus(), "không hợp lệ");
            throw new IllegalArgumentException("Đơn đang ở trạng thái \"" + label
                    + "\", chỉ sửa dịch vụ được lúc kiểm đồ");
        }
        if (paymentRepository.findByOrderId(order.getId()) != null) {
            throw new IllegalArgumentException("Đơn đã thanh toán, không sửa dịch vụ được");
        }
    }

    // Loại ảnh được chụp ở trạng thái hiện tại: kiểm đồ -> ảnh tiếp nhận, giặt xong chờ trả -> ảnh đóng gói
    private ImageStage photoStage(Order order) {
        if (order.getStatus() == OrderStatus.PENDING_PAYMENT) return ImageStage.INTAKE;
        if (order.getStatus() == OrderStatus.READY_FOR_PICKUP) return ImageStage.PACKED;
        return null;
    }

    private ImageStage stageOf(OrderImage image) {
        return image.getStage() == null ? ImageStage.INTAKE : image.getStage();
    }

    // Tìm dòng chi tiết và kiểm tra nó thuộc đúng đơn
    private OrderDetail findDetailOfOrder(Long orderId, Long detailId) {
        OrderDetail detail = orderDetailRepository.findById(detailId).orElse(null);
        if (detail == null || !detail.getOrder().getId().equals(orderId)) {
            return null;
        }
        return detail;
    }

    // Lưu ý: entity tên "Service" trùng với annotation @Service nên phải ghi đầy đủ package
    private vn.edu.iuh.tiemgiatsaykkkt.entities.Service findActiveService(Long serviceId) {
        if (serviceId == null) {
            throw new IllegalArgumentException("Chọn dịch vụ");
        }
        vn.edu.iuh.tiemgiatsaykkkt.entities.Service service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy dịch vụ id = " + serviceId));
        if (!service.getIsActive()) {
            throw new IllegalArgumentException("Dịch vụ " + service.getName() + " đang tạm ngưng");
        }
        return service;
    }

    // "15000.0" -> "15.000 đ", "3.0" -> "3"
    private static String money(double v) { return String.format("%,.0f", v).replace(',', '.') + " đ"; }
    private static String num(double v) { return v == Math.floor(v) ? String.valueOf((long) v) : String.valueOf(v); }

    // Đọc lại các dòng chi tiết, tính lại tổng tiền, lưu đơn
    private OrderResponse recalculate(Order order) {
        List<OrderDetail> details = orderDetailRepository.findByOrderId(order.getId());
        order.setOrderDetails(details);
        double subtotal = calculateTotal(details);
        double discount = calcDiscount(order, subtotal);
        order.setDiscountAmount(discount);
        order.setTotalPrice((double) Math.round(subtotal - discount + order.getShippingFee()));
        return toResponse(orderRepository.save(order));
    }

    // ===================== LỊCH HẸN LẤY / GIAO (R5) =====================
    // Mỗi buổi có 1 số thứ tự liên tục theo ngày: ngày × số buổi + vị trí buổi trong ngày.
    // Đánh số theo MỌI buổi (kể cả buổi đang tắt), để tắt buổi chiều thì lấy sáng vẫn giao được tối cùng ngày.
    // Buổi giao phải cách buổi lấy ít nhất MIN_GAP buổi (lấy sáng -> giao sớm nhất tối cùng ngày).
    private static final int MIN_GAP = 2;

    private void setSchedule(Order order, OrderRequest request) {
        List<DeliverySession> sessions = deliverySessionRepository.findAll().stream()
                .sorted(java.util.Comparator.comparing(DeliverySession::getStartTime)).toList();
        LocalDate maxDate = LocalDate.now().plusDays(3);
        Long pickupIdx = null;
        if (request.getPickupDate() != null && request.getPickupSessionId() != null) {
            if (request.getPickupDate().isAfter(maxDate)) {
                throw new IllegalArgumentException("Ngày lấy đồ chỉ được chọn trong vòng 4 ngày tới");
            }
            DeliverySession ses = pickSession(sessions, request.getPickupSessionId());
            if (!LocalDateTime.of(request.getPickupDate(), ses.getStartTime()).isAfter(LocalDateTime.now())) {
                throw new IllegalArgumentException("Buổi lấy đồ " + ses.getName() + " " + request.getPickupDate() + " đã qua, chọn buổi khác");
            }
            order.setPickupDate(request.getPickupDate());
            order.setPickupSession(ses);
            pickupIdx = slot(sessions, request.getPickupDate(), ses);
        }
        if (!order.getIsDelivery()) return;
        if (request.getReturnDate() == null || request.getReturnSessionId() == null) {
            throw new IllegalArgumentException("Giao tận nhà cần chọn ngày và buổi giao");
        }
        if (request.getReturnDate().isAfter(maxDate)) {
            throw new IllegalArgumentException("Ngày giao đồ chỉ được chọn trong vòng 4 ngày tới");
        }
        DeliverySession ses = pickSession(sessions, request.getReturnSessionId());
        // Đơn tại quầy (không hẹn lấy): tính từ buổi đang diễn ra lúc nhận đồ
        long from = pickupIdx != null ? pickupIdx : currentSlot(sessions);
        if (slot(sessions, request.getReturnDate(), ses) - from < MIN_GAP) {
            throw new IllegalArgumentException("Buổi giao phải cách " + (pickupIdx != null ? "buổi lấy" : "lúc nhận đồ") + " ít nhất " + MIN_GAP + " buổi");
        }
        order.setReturnDate(request.getReturnDate());
        order.setReturnSession(ses);
    }

    private DeliverySession pickSession(List<DeliverySession> sessions, Long id) {
        return sessions.stream().filter(s -> s.getId().equals(id) && Boolean.TRUE.equals(s.getIsActive())).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Buổi giao nhận không tồn tại hoặc đang tắt"));
    }

    private long slot(List<DeliverySession> sessions, LocalDate date, DeliverySession ses) {
        return date.toEpochDay() * sessions.size() + sessions.indexOf(ses);
    }

    // Buổi đã bắt đầu gần nhất hôm nay (chưa tới buổi nào thì coi như trước buổi đầu)
    private long currentSlot(List<DeliverySession> sessions) {
        java.time.LocalTime now = java.time.LocalTime.now();
        long started = sessions.stream().filter(s -> !s.getStartTime().isAfter(now)).count();
        return LocalDate.now().toEpochDay() * sessions.size() + started - 1;
    }

    // "0901 000.001" -> "0901000001"; phải là số điện thoại VN 10 số bắt đầu bằng 0
    private String normalizePhone(String phone) {
        String p = phone == null ? "" : phone.replaceAll("[\\s.\\-]", "");
        if (!p.matches("0\\d{9}")) {
            throw new IllegalArgumentException("Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0");
        }
        return p;
    }

    // Chép thông tin chung từ request sang entity Order
    private Order buildOrder(OrderRequest request, boolean online) {
        Order order = new Order();

        if (request.getCustomerId() != null) {
            Customer customer = customerRepository.findById(request.getCustomerId())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Không tìm thấy khách hàng id = " + request.getCustomerId()));
            order.setCustomer(customer);
            // Đơn có tài khoản luôn lấy tên và SĐT từ tài khoản, không tin dữ liệu client gửi lên
            order.setCustomerName(customer.getName());
            order.setCustomerPhone(customer.getPhoneNumber());
        } else {
            // Khách vãng lai: bắt buộc nhập tên và SĐT hợp lệ
            if (request.getCustomerName() == null || request.getCustomerName().isBlank()) {
                throw new IllegalArgumentException("Nhập họ tên khách hàng");
            }
            order.setCustomerName(request.getCustomerName().trim());
            order.setCustomerPhone(normalizePhone(request.getCustomerPhone()));
        }

        // Cách gửi đồ (shipper lấy / tự mang tới) và cách nhận lại (shipper giao / tự tới lấy) chọn riêng
        order.setIsPickup(Boolean.TRUE.equals(request.getIsPickup()));
        order.setIsDelivery(Boolean.TRUE.equals(request.getIsDelivery()));
        boolean atHome = order.getIsPickup() || order.getIsDelivery();

        // T10: Đơn online có lấy/giao tận nhà bắt buộc chọn addressId trong sổ địa chỉ; chỉ đơn tại quầy mới nhận địa chỉ gõ tay
        String street;
        Long areaId;
        if (atHome && online) {
            if (request.getAddressId() == null) {
                throw new IllegalArgumentException("Vui lòng chọn địa chỉ trong sổ địa chỉ");
            }
            Address addr = addressRepository.findById(request.getAddressId())
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy địa chỉ đã chọn"));
            if (order.getCustomer() != null && addr.getCustomer() != null
                    && !addr.getCustomer().getId().equals(order.getCustomer().getId())) {
                throw new IllegalArgumentException("Địa chỉ không thuộc tài khoản của bạn");
            }
            street = addr.getAddress();
            areaId = addr.getDeliveryArea() != null ? addr.getDeliveryArea().getId() : null;
        } else {
            street = request.getReceiverStreet();
            areaId = request.getDeliveryAreaId();
            if (atHome && request.getAddressId() != null) {
                Address addr = addressRepository.findById(request.getAddressId())
                        .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy địa chỉ đã chọn"));
                if (order.getCustomer() != null && addr.getCustomer() != null
                        && !addr.getCustomer().getId().equals(order.getCustomer().getId())) {
                    throw new IllegalArgumentException("Địa chỉ không thuộc tài khoản của bạn");
                }
                street = addr.getAddress();
                areaId = addr.getDeliveryArea() != null ? addr.getDeliveryArea().getId() : null;
            }
        }
        if (atHome && (street == null || street.isBlank() || areaId == null)) {
            throw new IllegalArgumentException("Lấy hoặc giao tận nhà cần có địa chỉ và phường");
        }
        setSchedule(order, request);

        String recvName = request.getReceiverName();
        if (recvName != null) {
            if (recvName.isBlank()) {
                throw new IllegalArgumentException("Tên người nhận không được để trống");
            }
            order.setReceiverName(recvName.trim());
        } else {
            order.setReceiverName(order.getCustomerName());
        }

        String recvPhone = request.getReceiverPhone();
        if (recvPhone != null) {
            order.setReceiverPhone(normalizePhone(recvPhone));
        } else {
            order.setReceiverPhone(order.getCustomerPhone());
        }

        order.setReceiverStreet(street != null ? street.trim() : null);
        order.setNote(request.getNote() != null ? request.getNote().trim() : null);

        // Phí ship theo lượt (R4): lấy tận nhà 1 lượt + giao tận nhà 1 lượt; tự mang tới / tự tới lấy thì không tính
        if (atHome) {
            final Long resolvedAreaId = areaId;
            DeliveryArea area = deliveryAreaRepository.findById(resolvedAreaId)
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Không tìm thấy khu vực id = " + resolvedAreaId));
            if (!area.getIsActive()) {
                throw new IllegalArgumentException("Khu vực " + area.getName() + " hiện không giao nhận");
            }
            order.setDeliveryArea(area);
            int turns = (order.getIsPickup() ? 1 : 0) + (order.getIsDelivery() ? 1 : 0);
            order.setShippingFee(area.getFeePerTurn() * turns);
        } else {
            order.setShippingFee(0);
        }

        // Áp dụng khuyến mãi nếu có
        if (request.getPromotionId() != null) {
            Promotion promotion = promotionRepository.findById(request.getPromotionId())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Không tìm thấy khuyến mãi id = " + request.getPromotionId()));
            LocalDate today = LocalDate.now();
            boolean inDate = (promotion.getStartDate() == null || !today.isBefore(promotion.getStartDate()))
                    && (promotion.getEndDate() == null || !today.isAfter(promotion.getEndDate()));
            if (!Boolean.TRUE.equals(promotion.getActive()) || !inDate) {
                throw new IllegalArgumentException("Khuyến mãi \"" + promotion.getName() + "\" không còn hiệu lực");
            }
            order.setPromotion(promotion);
        }

        return order;
    }

    // Lưu đơn + từng dòng chi tiết, tính tổng tiền
    private OrderResponse saveOrder(Order order, List<OrderItemRequest> items) {
        if (items == null || items.isEmpty()) {
            throw new IllegalArgumentException("Đơn hàng phải có ít nhất 1 dịch vụ");
        }
        order.setTotalPrice(0.0);
        order = orderRepository.save(order);   // lưu trước để có id

        // T13: Gộp các dòng trùng serviceId trước khi lưu để 1 đơn không có 2 dòng cùng dịch vụ
        Map<Long, OrderItemRequest> merged = new java.util.LinkedHashMap<>();
        for (OrderItemRequest raw : items) {
            if (raw.getServiceId() == null) {
                throw new IllegalArgumentException("Chọn dịch vụ");
            }
            if (raw.getQuantity() <= 0) {
                throw new IllegalArgumentException("Số lượng dịch vụ phải lớn hơn 0");
            }
            OrderItemRequest acc = merged.get(raw.getServiceId());
            if (acc == null) {
                OrderItemRequest copy = new OrderItemRequest();
                copy.setServiceId(raw.getServiceId());
                copy.setQuantity(raw.getQuantity());
                copy.setItemCondition(raw.getItemCondition() != null ? raw.getItemCondition().trim() : null);
                merged.put(raw.getServiceId(), copy);
            } else {
                acc.setQuantity(acc.getQuantity() + raw.getQuantity());
                String cond = raw.getItemCondition() != null ? raw.getItemCondition().trim() : "";
                if (!cond.isEmpty()) {
                    acc.setItemCondition(acc.getItemCondition() == null || acc.getItemCondition().isEmpty()
                            ? cond : acc.getItemCondition() + "; " + cond);
                }
            }
        }

        List<OrderDetail> details = new ArrayList<>();
        for (OrderItemRequest item : merged.values()) {
            vn.edu.iuh.tiemgiatsaykkkt.entities.Service service = findActiveService(item.getServiceId());
            QuantityRule.check(service, item.getQuantity());

            OrderDetail detail = new OrderDetail();
            detail.setOrder(order);
            detail.setService(service);
            detail.setQuantity(item.getQuantity());
            detail.setUnitPrice(service.getPrice());   // lưu giá tại thời điểm đặt
            detail.setItemCondition(item.getItemCondition());
            details.add(orderDetailRepository.save(detail));
            // ghi hành vi đặt dịch vụ (user tracking, phần Thanh); khách vãng lai thì customerId = null
            userEventService.record(EventType.ORDER, service.getId(), order.getCustomer() == null ? null : order.getCustomer().getId(), null);
        }

        order.setOrderDetails(details);
        double subtotal = calculateTotal(details);
        double discount = calcDiscount(order, subtotal);
        order.setDiscountAmount(discount);
        order.setTotalPrice((double) Math.round(subtotal - discount + order.getShippingFee()));
        return toResponse(orderRepository.save(order));
    }

    // Tính số tiền giảm giá dựa trên promotion gắn vào đơn và tổng tiền hàng (chưa kể ship)
    private double calcDiscount(Order order, double subtotal) {
        Promotion promotion = order.getPromotion();
        if (promotion == null || promotion.getDiscount() == null || promotion.getDiscount() <= 0) return 0;
        // Kiểm tra điều kiện kg tối thiểu
        if (promotion.getKg() != null && promotion.getKg() > 0) {
            double totalKg = 0;
            if (order.getOrderDetails() != null) {
                for (OrderDetail d : order.getOrderDetails()) {
                    if (d.getService() != null && "KG".equalsIgnoreCase(d.getService().getUnit())) {
                        totalKg += d.getQuantity();
                    }
                }
            }
            if (totalKg < promotion.getKg()) return 0;
        }
        return Math.round(subtotal * promotion.getDiscount() / 100.0);
    }

    // "Sáng (08:00–11:00)"
    private String sessionText(DeliverySession s) {
        if (s == null) return null;
        return s.getName() + " (" + s.getStartTime().toString().substring(0, 5) + "–" + s.getEndTime().toString().substring(0, 5) + ")";
    }

    private double calculateTotal(List<OrderDetail> details) {
        long total = 0;
        for (OrderDetail d : details) {
            total += Math.round(d.getQuantity() * d.getUnitPrice());
        }
        return total;
    }

    private List<OrderResponse> toResponseList(List<Order> orders) {
        if (orders.isEmpty()) return List.of();
        Map<Long, Integer> failedByOrder = new HashMap<>();
        List<Long> orderIds = orders.stream().map(Order::getId).toList();
        for (var row : deliveryAssignmentRepository.countByOrdersAndTypeAndStatus(orderIds, "RETURN", DeliveryStatus.FAILED)) {
            failedByOrder.put(row.getOrderId(), row.getCount());
        }
        Map<Long, List<DeliveryAssignment>> tripsByOrder = new HashMap<>();
        for (DeliveryAssignment a : deliveryAssignmentRepository.findByOrderIdsWithStaff(orderIds)) {
            tripsByOrder.computeIfAbsent(a.getOrder().getId(), k -> new ArrayList<>()).add(a);
        }
        List<OrderResponse> result = new ArrayList<>();
        for (Order o : orders) {
            result.add(toResponse(o, failedByOrder.getOrDefault(o.getId(), 0), tripsByOrder.getOrDefault(o.getId(), List.of())));
        }
        return result;
    }

    // Chuyển entity -> DTO trả về Front-End
    private OrderResponse toResponse(Order order) {
        List<DeliveryAssignment> trips = deliveryAssignmentRepository.findByOrderId(order.getId());
        int failedReturns = (int) trips.stream()
                .filter(a -> "RETURN".equals(a.getAssignmentType()) && a.getDeliveryStatus() == DeliveryStatus.FAILED).count();
        return toResponse(order, failedReturns, trips);
    }

    // Lượt tiêu biểu của 1 chiều: đã xong > đang mở (đã phân / đang đi) > hụt gần nhất
    private static DeliveryAssignment tripOf(List<DeliveryAssignment> trips, String type) {
        DeliveryAssignment best = null;
        for (DeliveryAssignment a : trips) {
            if (!type.equals(a.getAssignmentType()) || a.getDeliveryStatus() == null) continue;
            if (best == null || rank(a) > rank(best) || (rank(a) == rank(best) && a.getId() > best.getId())) best = a;
        }
        return best;
    }

    private static int rank(DeliveryAssignment a) {
        return switch (a.getDeliveryStatus()) { case DELIVERED -> 3; case DELIVERING, ASSIGNED -> 2; case FAILED -> 1; };
    }

    private OrderResponse toResponse(Order order, int failedReturns, List<DeliveryAssignment> trips) {
        OrderResponse r = new OrderResponse();
        r.setId(order.getId());
        r.setStatus(order.getStatus());
        r.setTotalPrice(order.getTotalPrice() != null ? order.getTotalPrice() : 0);
        r.setShippingFee(order.getShippingFee());
        r.setNote(order.getNote());
        r.setIsPickup(order.getIsPickup());
        r.setIsDelivery(order.homeDelivery());
        r.setPickupDate(order.getPickupDate());
        r.setPickupSessionName(sessionText(order.getPickupSession()));
        r.setReturnDate(order.getReturnDate());
        r.setReturnSessionName(sessionText(order.getReturnSession()));
        if (order.getPickupSession() != null) r.setPickupSessionId(order.getPickupSession().getId());
        if (order.getReturnSession() != null) r.setReturnSessionId(order.getReturnSession().getId());
        r.setReceivedDate(order.getReceivedDate());
        r.setReturnedDate(order.getReturnedDate());
        r.setReadyDate(order.getReadyDate());
        // R15: đồ giặt xong đang nằm ở tiệm -> đếm số ngày chờ khách (đơn cũ chưa có readyDate thì tính từ lúc nhận đồ)
        if (order.getStatus() == OrderStatus.READY_FOR_PICKUP || order.getStatus() == OrderStatus.FAILED) {
            LocalDateTime from = order.getReadyDate() != null ? order.getReadyDate() : order.getReceivedDate();
            if (from != null) {
                int days = (int) java.time.temporal.ChronoUnit.DAYS.between(from.toLocalDate(), java.time.LocalDate.now());
                r.setWaitingDays(days);
                r.setOverdue(days > HOLD_DAYS);
            }
        }
        r.setFailedReturns(failedReturns);
        r.setCustomerName(order.getCustomerName());
        r.setCustomerPhone(order.getCustomerPhone());
        r.setReceiverName(order.getReceiverName());
        r.setReceiverPhone(order.getReceiverPhone());
        r.setReceiverStreet(order.getReceiverStreet());
        if (order.getCustomer() != null) {
            r.setCustomerId(order.getCustomer().getId());
            if (r.getCustomerName() == null) r.setCustomerName(order.getCustomer().getName());        // đơn online: lấy từ tài khoản
            if (r.getCustomerPhone() == null) r.setCustomerPhone(order.getCustomer().getPhoneNumber());
        }
        if (order.getDeliveryArea() != null) {
            r.setDeliveryAreaName(order.getDeliveryArea().getName());
        }
        if (order.getReceivingStaff() != null) {
            r.setReceivingStaffName(order.getReceivingStaff().getName());
        }
        DeliveryAssignment pickup = tripOf(trips, "PICKUP"), ret = tripOf(trips, "RETURN");
        if (pickup != null) {
            r.setPickupTrip(pickup.getDeliveryStatus().name());
            if (pickup.getDeliveryStaff() != null) r.setPickupShipper(pickup.getDeliveryStaff().getName());
        }
        if (ret != null) {
            r.setReturnTrip(ret.getDeliveryStatus().name());
            if (ret.getDeliveryStaff() != null) r.setReturnShipper(ret.getDeliveryStaff().getName());
        }
        r.setDiscountAmount(order.getDiscountAmount() != null ? order.getDiscountAmount() : 0);
        if (order.getPromotion() != null) {
            r.setPromotionId(order.getPromotion().getId());
            r.setPromotionName(order.getPromotion().getName());
        }

        List<OrderItemResponse> items = new ArrayList<>();
        if (order.getOrderDetails() != null) {
            for (OrderDetail d : order.getOrderDetails()) {
                OrderItemResponse i = new OrderItemResponse();
                i.setDetailId(d.getId());
                i.setServiceId(d.getService().getId());
                i.setServiceName(d.getService().getName());
                i.setUnit(d.getService().getUnit());
                i.setQuantity(d.getQuantity());
                i.setUnitPrice(d.getUnitPrice());
                i.setSubtotal(Math.round(d.getQuantity() * d.getUnitPrice()));
                i.setItemCondition(d.getItemCondition());
                items.add(i);
            }
        }
        r.setItems(items);

        // ảnh tiếp nhận: đọc từ bảng order_image
        List<OrderImageResponse> images = new ArrayList<>();
        for (OrderImage img : orderImageRepository.findByOrderId(order.getId())) {
            OrderImageResponse ir = new OrderImageResponse();
            ir.setId(img.getId());
            ir.setImgUrl(img.getImgUrl());
            ir.setNote(img.getNote());
            ir.setCreatedAt(img.getCreatedAt());
            ir.setStage(stageOf(img).name());
            images.add(ir);
        }
        r.setImages(images);
        return r;
    }
}
