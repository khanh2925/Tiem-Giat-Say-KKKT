package vn.edu.iuh.tiemgiatsaykkkt.security;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Objects;

// Người đang đăng nhập (lấy từ phiên, không tin id trình duyệt gửi lên).
// Controller gọi checkCustomer / checkSelf để khách chỉ xem, sửa được dữ liệu của chính mình.
@Component
public class CurrentUser {

    // Tạo "vé" đăng nhập lưu vào phiên: principal = id tài khoản, quyền = ROLE_<vai trò>
    public static Authentication token(Long userId, String roleName) {
        return new UsernamePasswordAuthenticationToken(userId, null, List.of(new SimpleGrantedAuthority("ROLE_" + roleName)));
    }

    // id tài khoản đang đăng nhập, null nếu chưa đăng nhập
    public Long id() {
        Authentication a = SecurityContextHolder.getContext().getAuthentication();
        return a != null && a.getPrincipal() instanceof Long id ? id : null;
    }

    // ADMIN / STAFF / SHIPPER / CUSTOMER, null nếu chưa đăng nhập
    public String role() {
        Authentication a = SecurityContextHolder.getContext().getAuthentication();
        if (a == null || !(a.getPrincipal() instanceof Long)) return null;
        return a.getAuthorities().stream().map(g -> g.getAuthority().replace("ROLE_", "")).findFirst().orElse(null);
    }

    // Quản lý hoặc nhân viên quầy: xem được dữ liệu của mọi khách
    public boolean isStaff() {
        return "ADMIN".equals(role()) || "STAFF".equals(role());
    }

    public boolean is(String role) {
        return role.equals(role());
    }

    // Dữ liệu thuộc khách customerId: chỉ chính khách đó hoặc quầy / quản lý được đụng tới
    // Thao tác GHI nhân danh khách (đặt đơn, giỏ, đánh giá, hỗ trợ, địa chỉ): chỉ đúng khách chính chủ, quầy / quản lý không làm thay
    public void checkOwner(Long customerId) {
        if (!is("CUSTOMER") || !Objects.equals(id(), customerId)) throw new AccessDeniedException("Chỉ chính khách hàng mới làm được việc này");
    }

    public void checkCustomer(Long customerId) {
        if (isStaff()) return;
        if (!is("CUSTOMER") || !Objects.equals(id(), customerId)) throw new AccessDeniedException("Không phải dữ liệu của bạn");
    }

    // Hồ sơ tài khoản userId: chính chủ hoặc quản lý
    public void checkSelf(Long userId) {
        if (is("ADMIN")) return;
        if (!Objects.equals(id(), userId)) throw new AccessDeniedException("Không phải tài khoản của bạn");
    }

    // id khách để lọc dữ liệu cá nhân (chat, gợi ý): chỉ khi đang đăng nhập bằng tài khoản khách, ngược lại null
    public Long customerIdOrNull() {
        return is("CUSTOMER") ? id() : null;
    }

    // Shipper chỉ làm việc trên lượt của mình: bỏ qua staffId gửi lên. Quầy / quản lý thì giữ staffId (xem của shipper khác)
    public Long shipperId(Long requested) {
        return is("SHIPPER") ? id() : requested;
    }
}
