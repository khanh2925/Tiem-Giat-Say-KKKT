package vn.edu.iuh.tiemgiatsaykkkt.repositories;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Service;

import java.util.Collection;
import java.util.List;

@Repository
public interface ServiceRepository extends JpaRepository<Service, Long> {
    @EntityGraph(attributePaths = "category")
    @Query("select s from Service s")
    List<Service> findAllWithCategory();

    @EntityGraph(attributePaths = "category")
    List<Service> findByIdIn(Collection<Long> ids);

    // Tìm dịch vụ trùng tên (không phân biệt hoa thường) để chặn thêm / đổi tên trùng
    java.util.Optional<Service> findFirstByNameIgnoreCase(String name);
}
