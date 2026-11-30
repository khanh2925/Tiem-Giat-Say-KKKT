package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import vn.edu.iuh.tiemgiatsaykkkt.controllers.ServiceController;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ServiceResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.ServiceCategory;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.ServiceCategoryRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.ServiceRepository;
import vn.edu.iuh.tiemgiatsaykkkt.security.CurrentUser;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ServiceCategoryServiceTest {

    @Mock
    private ServiceCategoryRepository categoryRepository;

    @InjectMocks
    private ServiceCategoryService categoryService;

    @Test
    void themLoaiDichVuThanhCong() {
        ServiceCategory category = new ServiceCategory();
        category.setName("Giặt sấy thông thường");

        when(categoryRepository.findAll()).thenReturn(List.of());
        when(categoryRepository.save(any(ServiceCategory.class))).thenAnswer(invocation -> {
            ServiceCategory c = invocation.getArgument(0);
            c.setId(1L);
            return c;
        });

        ServiceCategory saved = categoryService.save(category);

        assertNotNull(saved);
        assertEquals(1L, saved.getId());
        assertEquals("Giặt sấy thông thường", saved.getName());
        verify(categoryRepository, times(1)).save(category);
    }

    @Test
    void suaLoaiDichVuThanhCong() {
        ServiceCategory existing = new ServiceCategory();
        existing.setId(2L);
        existing.setName("Giặt hấp cũ");

        ServiceCategory updated = new ServiceCategory();
        updated.setId(2L);
        updated.setName("Giặt hấp cao cấp");

        when(categoryRepository.findAll()).thenReturn(List.of(existing));
        when(categoryRepository.save(any(ServiceCategory.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ServiceCategory result = categoryService.save(updated);

        assertNotNull(result);
        assertEquals(2L, result.getId());
        assertEquals("Giặt hấp cao cấp", result.getName());
        verify(categoryRepository, times(1)).save(updated);
    }

    @Test
    void save_thatBaiKhiTenDeTrong() {
        ServiceCategory category = new ServiceCategory();
        category.setName("   ");

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> categoryService.save(category));
        assertEquals("Tên loại dịch vụ không được để trống", ex.getMessage());
        verify(categoryRepository, never()).save(any());
    }

    @Test
    void save_thatBaiKhiTenTrungLoaiKhac() {
        ServiceCategory existing = new ServiceCategory();
        existing.setId(1L);
        existing.setName("Giặt ủi");

        ServiceCategory newCat = new ServiceCategory();
        newCat.setId(2L);
        newCat.setName("giặt ủi"); // trùng không phân biệt hoa thường

        when(categoryRepository.findAll()).thenReturn(List.of(existing));

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> categoryService.save(newCat));
        assertEquals("Loại dịch vụ 'giặt ủi' đã tồn tại", ex.getMessage());
        verify(categoryRepository, never()).save(any());
    }

    @Test
    void delete_dangCoDichVuDung_khongDuocXoaVaBaoLoiTheoQuyTacR14() {
        doThrow(new DataIntegrityViolationException("FK constraint"))
                .when(categoryRepository).flush();

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> categoryService.delete(1L));

        assertTrue(ex.getMessage().contains("Loại dịch vụ này còn dịch vụ bên trong, không xoá được"));
        verify(categoryRepository, times(1)).deleteById(1L);
        verify(categoryRepository, times(1)).flush();
    }

    @Test
    void delete_chuaAiDung_xoaThanhCong() {
        doNothing().when(categoryRepository).deleteById(2L);
        doNothing().when(categoryRepository).flush();

        assertDoesNotThrow(() -> categoryService.delete(2L));

        verify(categoryRepository, times(1)).deleteById(2L);
        verify(categoryRepository, times(1)).flush();
    }

    @Test
    void findAllVaFindById() {
        ServiceCategory cat = new ServiceCategory();
        cat.setId(1L);
        cat.setName("Giặt là");

        when(categoryRepository.findAll()).thenReturn(List.of(cat));
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(cat));
        when(categoryRepository.findById(999L)).thenReturn(Optional.empty());

        assertEquals(1, categoryService.findAll().size());
        assertEquals("Giặt là", categoryService.findById(1L).getName());
        assertNull(categoryService.findById(999L));
    }

    @Test
    void toggleActive_batTatDichVu_dangHoatDongThanhTamNgung() {
        ServiceRepository serviceRepo = mock(ServiceRepository.class);
        ServiceCategoryRepository catRepo = mock(ServiceCategoryRepository.class);
        CurrentUser me = mock(CurrentUser.class);
        ServiceController controller = new ServiceController(new ServiceCatalogService(serviceRepo, catRepo), me);

        vn.edu.iuh.tiemgiatsaykkkt.entities.Service s = new vn.edu.iuh.tiemgiatsaykkkt.entities.Service();
        s.setId(10L);
        s.setName("Giặt sấy tiêu chuẩn");
        s.setIsActive(true);

        when(serviceRepo.findById(10L)).thenReturn(Optional.of(s));
        when(serviceRepo.save(any(vn.edu.iuh.tiemgiatsaykkkt.entities.Service.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ResponseEntity<ServiceResponse> response = controller.toggleActive(10L);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertFalse(response.getBody().getIsActive());
        assertFalse(s.getIsActive());
        verify(serviceRepo, times(1)).save(s);
    }

    @Test
    void toggleActive_batTatDichVu_dangTamNgungThanhHoatDong() {
        ServiceRepository serviceRepo = mock(ServiceRepository.class);
        ServiceCategoryRepository catRepo = mock(ServiceCategoryRepository.class);
        CurrentUser me = mock(CurrentUser.class);
        ServiceController controller = new ServiceController(new ServiceCatalogService(serviceRepo, catRepo), me);

        vn.edu.iuh.tiemgiatsaykkkt.entities.Service s = new vn.edu.iuh.tiemgiatsaykkkt.entities.Service();
        s.setId(11L);
        s.setName("Tẩy trắng cao cấp");
        s.setIsActive(false);

        when(serviceRepo.findById(11L)).thenReturn(Optional.of(s));
        when(serviceRepo.save(any(vn.edu.iuh.tiemgiatsaykkkt.entities.Service.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ResponseEntity<ServiceResponse> response = controller.toggleActive(11L);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertTrue(response.getBody().getIsActive());
        assertTrue(s.getIsActive());
        verify(serviceRepo, times(1)).save(s);
    }

    @Test
    void toggleActive_idKhongTonTai_traVe404() {
        ServiceRepository serviceRepo = mock(ServiceRepository.class);
        ServiceCategoryRepository catRepo = mock(ServiceCategoryRepository.class);
        CurrentUser me = mock(CurrentUser.class);
        ServiceController controller = new ServiceController(new ServiceCatalogService(serviceRepo, catRepo), me);

        when(serviceRepo.findById(999L)).thenReturn(Optional.empty());

        ResponseEntity<ServiceResponse> response = controller.toggleActive(999L);

        assertEquals(HttpStatus.NOT_FOUND, response.getStatusCode());
        verify(serviceRepo, never()).save(any());
    }
}
