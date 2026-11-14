package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.entities.PaymentMethod;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PaymentMethodRepository;

import java.util.List;
import java.util.Objects;

@Service
public class PaymentMethodService {

    private final PaymentMethodRepository repository;

    public PaymentMethodService(PaymentMethodRepository repository) {
        this.repository = repository;
    }

    public List<PaymentMethod> findAll() {
        return repository.findAll();
    }

    public PaymentMethod findById(Long id) {
        return repository.findById(id).orElse(null);
    }

    // Thêm/sửa: tên không rỗng, không trùng phương thức khác (không phân biệt hoa thường)
    public PaymentMethod save(PaymentMethod paymentMethod) {
        if (paymentMethod.getName() == null || paymentMethod.getName().isBlank())
            throw new IllegalArgumentException("Tên phương thức thanh toán không được để trống");
        String name = paymentMethod.getName().trim();
        boolean duplicated = repository.findAll().stream()
                .anyMatch(m -> !Objects.equals(m.getId(), paymentMethod.getId()) && name.equalsIgnoreCase(m.getName()));
        if (duplicated) throw new IllegalArgumentException("Phương thức thanh toán '" + name + "' đã tồn tại");
        paymentMethod.setName(name);
        if (paymentMethod.getIsActive() == null) paymentMethod.setIsActive(true);
        return repository.save(paymentMethod);
    }

    // Xoá: phương thức đã có thanh toán thì báo rõ thay vì lỗi 500
    @Transactional
    public void delete(Long id) {
        try {
            repository.deleteById(id);
            repository.flush();
        } catch (DataIntegrityViolationException e) {
            throw new IllegalArgumentException("Phương thức này đã được dùng để thanh toán, không xoá được. Hãy tạm ngưng thay vì xoá.");
        }
    }
}
