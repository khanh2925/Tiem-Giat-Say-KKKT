package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.ServiceRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ServiceResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Service;
import vn.edu.iuh.tiemgiatsaykkkt.entities.ServiceCategory;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.ServiceCategoryRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.ServiceRepository;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ServiceCatalogServiceTest {
    @Mock private ServiceRepository serviceRepository;
    @Mock private ServiceCategoryRepository categoryRepository;
    @InjectMocks private ServiceCatalogService serviceCatalogService;

    private ServiceRequest validReq(double price) {
        ServiceRequest req = new ServiceRequest();
        req.setName("Giặt test");
        req.setPrice(price);
        req.setUnit("KG");
        req.setCategoryId(1L);
        return req;
    }

    @Test
    void rejectsOutOfRangeOrFractionalPrice() {
        for (double bad : new double[]{0.001, 999, 10_000_001, 15000.5}) {
            assertThrows(IllegalArgumentException.class, () -> serviceCatalogService.create(validReq(bad)));
        }
    }

    @Test
    void acceptsIntegerPriceWithinRange() {
        ServiceCategory cat = new ServiceCategory();
        cat.setId(1L);
        cat.setName("Giặt sấy");
        when(serviceRepository.findFirstByNameIgnoreCase("Giặt test")).thenReturn(Optional.empty());
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(cat));
        when(serviceRepository.save(any(Service.class))).thenAnswer(inv -> {
            Service s = inv.getArgument(0);
            s.setId(10L);
            return s;
        });

        ServiceResponse res = serviceCatalogService.create(validReq(15000));
        assertEquals(15000.0, res.getPrice());
    }
}
