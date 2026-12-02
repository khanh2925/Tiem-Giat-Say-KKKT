package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.PromotionRequest;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Promotion;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.OrderRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PromotionRepository;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class PromotionServiceTest {

    @Mock PromotionRepository repository;
    @Mock OrderRepository orderRepository;
    @InjectMocks PromotionService service;

    private Promotion existing;

    @BeforeEach
    void setUp() {
        existing = new Promotion();
        existing.setId(5L);
        existing.setName("Giảm 10%");
        existing.setStartDate(LocalDate.now());
        existing.setEndDate(LocalDate.now().plusDays(10));
        existing.setDiscount(10);
        existing.setKg(5);
        existing.setActive(true);
        when(repository.findById(5L)).thenReturn(Optional.of(existing));
        when(repository.save(any())).thenAnswer(i -> i.getArgument(0));
    }

    private PromotionRequest req(int discount, int kg) {
        PromotionRequest r = new PromotionRequest();
        r.setName("Giảm 10%");
        r.setStartDate(LocalDate.now());
        r.setEndDate(LocalDate.now().plusDays(15));
        r.setDiscount(discount);
        r.setKg(kg);
        return r;
    }

    @Test
    void blocksDiscountChangeWhenPromotionUsedByOrder() {
        when(orderRepository.existsByPromotionId(5L)).thenReturn(true);
        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> service.update(5L, req(50, 5)));
        assertTrue(ex.getMessage().contains("Khuyến mãi đã có đơn dùng"));
        verify(repository, never()).save(any());
    }

    @Test
    void blocksKgChangeWhenPromotionUsedByOrder() {
        when(orderRepository.existsByPromotionId(5L)).thenReturn(true);
        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> service.update(5L, req(10, 8)));
        assertTrue(ex.getMessage().contains("Khuyến mãi đã có đơn dùng"));
        verify(repository, never()).save(any());
    }

    @Test
    void allowsNameOrDateChangeWhenPromotionUsedByOrder() {
        when(orderRepository.existsByPromotionId(5L)).thenReturn(true);
        PromotionRequest r = req(10, 5);
        r.setName("Giảm 10% mùa đông");
        var res = service.update(5L, r);
        assertNotNull(res);
        assertEquals("Giảm 10% mùa đông", res.getName());
    }

    @Test
    void allowsDiscountAndKgChangeWhenPromotionUnused() {
        when(orderRepository.existsByPromotionId(5L)).thenReturn(false);
        var res = service.update(5L, req(20, 3));
        assertNotNull(res);
        assertEquals(20, res.getDiscount());
        assertEquals(3, res.getKg());
    }
}
