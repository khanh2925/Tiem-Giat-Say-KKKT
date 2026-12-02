package vn.edu.iuh.tiemgiatsaykkkt.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Promotion;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface PromotionRepository extends JpaRepository<Promotion, Long> {

    List<Promotion> findByActiveTrue();

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);

    // Tìm các khuyến mãi đang kích hoạt và còn hiệu lực vào ngày chỉ định
    @Query("SELECT p FROM Promotion p WHERE p.active = true AND p.startDate <= :date AND p.endDate >= :date")
    List<Promotion> findValidPromotions(@Param("date") LocalDate date);

    // Khuyến mãi đang chạy và sắp chạy (chưa hết hạn), xếp theo ngày bắt đầu: cho khách xem trước
    @Query("SELECT p FROM Promotion p WHERE p.active = true AND p.endDate >= :date ORDER BY p.startDate, p.id")
    List<Promotion> findNotEnded(@Param("date") LocalDate date);

    // Tìm các khuyến mãi hợp lệ vào ngày chỉ định và thoả điều kiện số kg
    @Query("SELECT p FROM Promotion p WHERE p.active = true AND p.startDate <= :date AND p.endDate >= :date AND (p.kg IS NULL OR p.kg <= :kg)")
    List<Promotion> findValidPromotionsForKg(@Param("date") LocalDate date, @Param("kg") Integer kg);
}
