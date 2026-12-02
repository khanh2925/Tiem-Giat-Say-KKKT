package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.OrderImageRequest;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Employee;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
import vn.edu.iuh.tiemgiatsaykkkt.entities.OrderImage;
import vn.edu.iuh.tiemgiatsaykkkt.enums.ImageStage;
import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
import vn.edu.iuh.tiemgiatsaykkkt.orderlog.OrderLogService;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.*;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class OrderServiceImageAndErrorTest {

    @Mock OrderRepository orderRepository;
    @Mock OrderDetailRepository orderDetailRepository;
    @Mock OrderImageRepository orderImageRepository;
    @Mock ServiceRepository serviceRepository;
    @Mock CustomerRepository customerRepository;
    @Mock EmployeeRepository employeeRepository;
    @Mock DeliveryAreaRepository deliveryAreaRepository;
    @Mock DeliverySessionRepository deliverySessionRepository;
    @Mock PromotionRepository promotionRepository;
    @Mock PaymentRepository paymentRepository;
    @Mock DeliveryAssignmentRepository deliveryAssignmentRepository;
    @Mock OrderLogService orderLog;

    @InjectMocks OrderService service;

    @Test
    void addImageBlockedWhenCompletedOrCancelled() {
        Order completed = new Order();
        completed.setId(1L);
        completed.setStatus(OrderStatus.COMPLETED);
        when(orderRepository.findById(1L)).thenReturn(Optional.of(completed));

        OrderImageRequest req = new OrderImageRequest();
        req.setImgUrl("https://example.com/a.jpg");

        assertThrows(IllegalArgumentException.class, () -> service.addImage(1L, req));
        verify(orderImageRepository, never()).save(any());
    }

    @Test
    void addImageOnlyWhenInspectingOrPacking() {
        Order pending = new Order();
        pending.setId(4L);
        pending.setStatus(OrderStatus.PENDING);
        when(orderRepository.findById(4L)).thenReturn(Optional.of(pending));

        OrderImageRequest req = new OrderImageRequest();
        req.setImgUrl("https://example.com/a.jpg");

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> service.addImage(4L, req));
        assertTrue(ex.getMessage().contains("kiểm đồ"));
        verify(orderImageRepository, never()).save(any());

        // Giặt xong, chờ trả: ảnh chụp lúc này là ảnh đóng gói
        Order ready = new Order();
        ready.setId(6L);
        ready.setStatus(OrderStatus.READY_FOR_PICKUP);
        when(orderRepository.findById(6L)).thenReturn(Optional.of(ready));
        when(orderDetailRepository.findByOrderId(6L)).thenReturn(List.of());
        when(orderImageRepository.findByOrderId(6L)).thenReturn(List.of());
        service.addImage(6L, req);
        verify(orderImageRepository).save(argThat(img -> img.getStage() == ImageStage.PACKED));
    }

    @Test
    void intakeImageLockedAfterInspection() {
        Order ready = new Order();
        ready.setId(7L);
        ready.setStatus(OrderStatus.READY_FOR_PICKUP);
        OrderImage intake = new OrderImage();
        intake.setId(30L);
        intake.setOrder(ready);
        intake.setStage(ImageStage.INTAKE);
        when(orderImageRepository.findById(30L)).thenReturn(Optional.of(intake));

        assertThrows(IllegalArgumentException.class, () -> service.removeImage(7L, 30L));
        verify(orderImageRepository, never()).delete(any());
    }

    @Test
    void onlineOrderRecordsStaffWhoReceivedItems() {
        Order online = new Order();
        online.setId(8L);
        online.setStatus(OrderStatus.PENDING);
        Employee lan = new Employee(); lan.setId(9L); lan.setName("Lan");
        Employee minh = new Employee(); minh.setId(10L); minh.setName("Minh");
        when(orderRepository.findById(8L)).thenReturn(Optional.of(online));
        when(orderRepository.save(any())).thenAnswer(i -> i.getArgument(0));
        when(employeeRepository.findById(9L)).thenReturn(Optional.of(lan));
        when(employeeRepository.findById(10L)).thenReturn(Optional.of(minh));

        // Lan nhận đồ khách mang tới -> Lan là người tiếp nhận; Minh kiểm đồ sau đó không ghi đè
        assertEquals("Lan", service.updateStatus(8L, OrderStatus.PENDING_PAYMENT, 9L).getReceivingStaffName());
        assertEquals("Lan", service.updateStatus(8L, OrderStatus.PROCESSING, 10L).getReceivingStaffName());
    }

    @Test
    void removeImageBlockedWhenCancelledAndLogsWhenAllowed() {
        Order cancelled = new Order();
        cancelled.setId(2L);
        cancelled.setStatus(OrderStatus.CANCELLED);
        OrderImage img1 = new OrderImage();
        img1.setId(20L);
        img1.setOrder(cancelled);
        when(orderImageRepository.findById(20L)).thenReturn(Optional.of(img1));

        assertThrows(IllegalArgumentException.class, () -> service.removeImage(2L, 20L));
        verify(orderImageRepository, never()).delete(any());

        Order pending = new Order();
        pending.setId(3L);
        pending.setStatus(OrderStatus.PENDING_PAYMENT);
        OrderImage img2 = new OrderImage();
        img2.setId(21L);
        img2.setOrder(pending);
        img2.setNote("Vết ố");
        when(orderImageRepository.findById(21L)).thenReturn(Optional.of(img2));
        when(orderDetailRepository.findByOrderId(3L)).thenReturn(List.of());
        when(orderImageRepository.findByOrderId(3L)).thenReturn(List.of());

        service.removeImage(3L, 21L);
        verify(orderImageRepository).delete(img2);
        verify(orderLog).log(eq(3L), eq("IMAGE"), contains("Xóa ảnh tiếp nhận"));
    }

    @Test
    void addDetailUsesVietnameseStatusAndHandlesNullServiceId() {
        Order completed = new Order();
        completed.setId(4L);
        completed.setStatus(OrderStatus.COMPLETED);
        when(orderRepository.findById(4L)).thenReturn(Optional.of(completed));

        vn.edu.iuh.tiemgiatsaykkkt.dtos.request.OrderItemRequest req = new vn.edu.iuh.tiemgiatsaykkkt.dtos.request.OrderItemRequest();
        req.setServiceId(1L);
        req.setQuantity(1.0);

        IllegalArgumentException ex1 = assertThrows(IllegalArgumentException.class, () -> service.addDetail(4L, req));
        assertTrue(ex1.getMessage().contains("Hoàn tất"));
        assertFalse(ex1.getMessage().contains("COMPLETED"));
        assertFalse(ex1.getMessage().contains("PENDING"));

        Order pending = new Order();
        pending.setId(5L);
        pending.setStatus(OrderStatus.PENDING_PAYMENT);
        when(orderRepository.findById(5L)).thenReturn(Optional.of(pending));

        vn.edu.iuh.tiemgiatsaykkkt.dtos.request.OrderItemRequest nullSvc = new vn.edu.iuh.tiemgiatsaykkkt.dtos.request.OrderItemRequest();
        nullSvc.setServiceId(null);
        nullSvc.setQuantity(1.0);

        IllegalArgumentException ex2 = assertThrows(IllegalArgumentException.class, () -> service.addDetail(5L, nullSvc));
        assertEquals("Chọn dịch vụ", ex2.getMessage());
    }
}
