package vn.edu.iuh.tiemgiatsaykkkt.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ServiceEventCount;
import vn.edu.iuh.tiemgiatsaykkkt.entities.UserEvent;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface UserEventRepository extends JpaRepository<UserEvent, Long> {

    // SQL đếm (không để AI đếm): mỗi dịch vụ có bao nhiêu lần xem / thêm giỏ / đặt kể từ mốc :from
    @Query("""
           SELECT new vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ServiceEventCount(e.service.id, e.service.name, e.eventType, COUNT(e))
           FROM UserEvent e
           WHERE e.createdAt >= :from
           GROUP BY e.service.id, e.service.name, e.eventType
           """)
    List<ServiceEventCount> countByServiceSince(@Param("from") LocalDateTime from);
}
