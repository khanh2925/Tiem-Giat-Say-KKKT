package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.springframework.stereotype.Service;
import vn.edu.iuh.tiemgiatsaykkkt.entities.ServiceCategory;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.ServiceCategoryRepository;

import java.util.List;

@Service
public class ServiceCategoryService {

    private final ServiceCategoryRepository repository;

    // Spring tự truyền repository vào (Dependency Injection qua constructor)
    public ServiceCategoryService(ServiceCategoryRepository repository) {
        this.repository = repository;
    }

    public List<ServiceCategory> findAll() {
        return repository.findAll();
    }

    public ServiceCategory findById(Long id) {
        return repository.findById(id).orElse(null);
    }

    public ServiceCategory save(ServiceCategory category) {
        return repository.save(category);
    }

    public void delete(Long id) {
        repository.deleteById(id);
    }
}
