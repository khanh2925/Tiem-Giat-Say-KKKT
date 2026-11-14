package vn.edu.iuh.tiemgiatsaykkkt.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Customer;
import java.util.List;

@Repository
public interface CustomerRepository extends JpaRepository<Customer, Long> {
    List<Customer> findByNameContainingIgnoreCaseOrEmailContainingIgnoreCaseOrPhoneNumberContaining(
            String name, String email, String phoneNumber);

    // Tìm khách theo đúng số điện thoại (gắn đơn tại quầy vào tài khoản có sẵn - R1/R2)
    java.util.Optional<Customer> findFirstByPhoneNumber(String phoneNumber);
}
