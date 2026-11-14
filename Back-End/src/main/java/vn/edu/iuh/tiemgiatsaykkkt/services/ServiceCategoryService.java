package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.entities.ServiceCategory;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.ServiceCategoryRepository;

import java.util.List;
import java.util.Objects;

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

    // Thêm/sửa: tên không rỗng, không trùng loại khác (không phân biệt hoa thường)
    public ServiceCategory save(ServiceCategory category) {
        if (category.getName() == null || category.getName().isBlank())
            throw new IllegalArgumentException("Tên loại dịch vụ không được để trống");
        String name = category.getName().trim();
        boolean duplicated = repository.findAll().stream()
                .anyMatch(c -> !Objects.equals(c.getId(), category.getId()) && name.equalsIgnoreCase(c.getName()));
        if (duplicated) throw new IllegalArgumentException("Loại dịch vụ '" + name + "' đã tồn tại");
        category.setName(name);
        return repository.save(category);
    }

    // Xoá: loại còn dịch vụ thì báo rõ thay vì lỗi 500
    @Transactional
    public void delete(Long id) {
        try {
            repository.deleteById(id);
            repository.flush();
        } catch (DataIntegrityViolationException e) {
            throw new IllegalArgumentException("Loại dịch vụ này còn dịch vụ bên trong, không xoá được. Hãy chuyển các dịch vụ sang loại khác trước.");
        }
    }
}
