package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.springframework.stereotype.Service;
import vn.edu.iuh.tiemgiatsaykkkt.entities.PaymentMethod;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.PaymentMethodRepository;

import java.util.List;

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

    public PaymentMethod save(PaymentMethod paymentMethod) {
        return repository.save(paymentMethod);
    }

    public void delete(Long id) {
        repository.deleteById(id);
    }
}
