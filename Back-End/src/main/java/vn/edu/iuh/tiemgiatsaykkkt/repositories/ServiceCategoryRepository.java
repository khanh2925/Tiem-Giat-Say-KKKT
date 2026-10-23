package vn.edu.iuh.tiemgiatsaykkkt.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.edu.iuh.tiemgiatsaykkkt.entities.ServiceCategory;

// JpaRepository có sẵn: findAll, findById, save, deleteById...
@Repository
public interface ServiceCategoryRepository extends JpaRepository<ServiceCategory, Long> {
}
