package vn.edu.iuh.tiemgiatsaykkkt.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Service;

@Repository
public interface ServiceRepository extends JpaRepository<Service, Long> {
    // Tìm dịch vụ trùng tên (không phân biệt hoa thường) để chặn thêm / đổi tên trùng
    java.util.Optional<Service> findFirstByNameIgnoreCase(String name);
}
