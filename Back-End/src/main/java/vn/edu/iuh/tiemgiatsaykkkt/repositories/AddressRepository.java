package vn.edu.iuh.tiemgiatsaykkkt.repositories;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Address;

import java.util.List;
import java.util.Optional;

public interface AddressRepository extends JpaRepository<Address, Long> {
    @EntityGraph(attributePaths = "deliveryArea")
    List<Address> findByCustomerId(Long customerId);
    Optional<Address> findByIdAndCustomerId(Long id, Long customerId);
}
