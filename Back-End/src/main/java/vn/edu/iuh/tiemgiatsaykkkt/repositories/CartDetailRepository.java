package vn.edu.iuh.tiemgiatsaykkkt.repositories;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.edu.iuh.tiemgiatsaykkkt.entities.CartDetail;

import java.util.List;
import java.util.Optional;

public interface CartDetailRepository extends JpaRepository<CartDetail, Long> {
    @EntityGraph(attributePaths = "service")
    List<CartDetail> findByCartId(Long cartId);
    Optional<CartDetail> findByCartIdAndServiceId(Long cartId, Long serviceId);
    Optional<CartDetail> findByIdAndCartId(Long id, Long cartId);
}
