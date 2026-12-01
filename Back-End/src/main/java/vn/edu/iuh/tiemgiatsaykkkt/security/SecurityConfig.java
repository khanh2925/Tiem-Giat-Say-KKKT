package vn.edu.iuh.tiemgiatsaykkkt.security;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AnonymousAuthenticationFilter;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import vn.edu.iuh.tiemgiatsaykkkt.auth.ApiAuthFilter;
import vn.edu.iuh.tiemgiatsaykkkt.auth.AuthTokenService;

import java.io.IOException;

// Phân quyền API. Đăng nhập theo phiên: POST /api/auth/login lưu người dùng vào session (cookie JSESSIONID),
// các request sau trình duyệt tự gửi cookie. Vai trò: ADMIN (quản lý), STAFF (quầy), SHIPPER, CUSTOMER.
//   - Ai cũng xem được: dịch vụ, danh mục, khuyến mãi đang chạy, khu vực, buổi giao, đánh giá theo dịch vụ, tra cứu đơn bằng SĐT, chat
//   - Quản lý: báo cáo, nhân viên, thêm/sửa danh mục (dịch vụ, khuyến mãi, thanh toán, khu vực, buổi), khách hàng, ẩn đánh giá
//   - Quầy (+ quản lý): đơn hàng, thu tiền, phân công shipper, trả lời hỗ trợ
//   - Shipper (+ quầy, quản lý): việc giao nhận
//   - Còn lại (giỏ, đơn của tôi, địa chỉ, hồ sơ…): phải đăng nhập; controller kiểm thêm "đúng là dữ liệu của mình" (CurrentUser)
@Configuration
public class SecurityConfig {

        private static final String[] ADMIN_EDIT = { "/api/services/**", "/api/service-categories/**",
                        "/api/promotions/**",
                        "/api/payment-methods/**", "/api/del           ivery-areas/**", "/api/delivery-sessions/**",
                        "/api/employees/**" };

        @Bean
        public SecurityContextRepository securityContextRepository() {
                return new HttpSessionSecurityContextRepository();
        }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http, SecurityContextRepository repo,
                                           AccountService accountService, ObjectMapper objectMapper) throws Exception {
        http
            // Tài khoản bị khoá / đổi vai trò thì phiên đang mở mất hiệu lực ngay
            .addFilterAfter(new ActiveAccountFilter(accountService, objectMapper), SecurityContextHolderFilter.class)
            // API JSON dùng cookie SameSite=Lax (application.properties) nên trang lạ không gửi kèm được cookie khi POST
            .csrf(c -> c.disable())
            .cors(Customizer.withDefaults())                 // dùng cấu hình CORS trong WebConfig
            .httpBasic(b -> b.disable()).formLogin(f -> f.disable()).logout(l -> l.disable())
            .securityContext(s -> s.securityContextRepository(repo))
            // Chưa đăng nhập -> 401, sai vai trò -> 403; câu báo tiếng Việt như các lỗi khác
            .exceptionHandling(e -> e
                .authenticationEntryPoint((req, res, ex) ->
                        write(res, 401, "Bạn cần đăng nhập để làm việc này.", objectMapper))
                .accessDeniedHandler((req, res, ex) ->
                        write(res, 403, "Tài khoản của bạn không có quyền làm việc này.", objectMapper)))
            .authorizeHttpRequests(a -> a
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                // Công khai
                .requestMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**").permitAll()
                .requestMatchers("/api", "/api/auth", "/api/auth/login", "/api/auth/register", "/api/auth/logout").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/services/**", "/api/service-categories/**", "/api/promotions/active",
                        "/api/delivery-areas/**", "/api/delivery-sessions/**", "/api/reviews/service/**",
                        "/api/orders/lookup", "/api/recommendations", "/api/payment/vnpay-return", "/api/payment/payos-return").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/chat", "/api/events").permitAll()
                // Chỉ quản lý
                .requestMatchers("/api/reports/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.GET, "/api/users", "/api/reviews", "/api/promotions", "/api/promotions/*").hasRole("ADMIN")
                .requestMatchers("/api/reviews/*/toggle-hidden").hasRole("ADMIN")
                .requestMatchers(HttpMethod.POST, ADMIN_EDIT).hasRole("ADMIN")
                .requestMatchers(HttpMethod.PUT, ADMIN_EDIT).hasRole("ADMIN")
                .requestMatchers(HttpMethod.DELETE, ADMIN_EDIT).hasRole("ADMIN")
                .requestMatchers(HttpMethod.POST, "/api/customers").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/customers/*").hasRole("ADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/customers/*").hasRole("ADMIN")
                // Xem danh sách: quầy + quản lý (quản lý cần cho Quản lý khách hàng, Tra cứu, Giao nhận)
                .requestMatchers(HttpMethod.GET, "/api/customers", "/api/orders",
                        "/api/payment-methods/**", "/api/employees/**").hasAnyRole("ADMIN", "STAFF")
                // Việc của nhân viên quầy (sơ đồ use case: Tạo đơn tại quầy, Quản lý đơn hàng gồm thu tiền và phân công ship,
                // Xử lý yêu cầu hỗ trợ). Quản lý không làm thay
                .requestMatchers(HttpMethod.GET, "/api/support-requests").hasRole("STAFF")
                .requestMatchers(HttpMethod.POST, "/api/orders/counter", "/api/orders/*/details", "/api/orders/*/images",
                        "/api/payments", "/api/delivery-assignments").hasRole("STAFF")
                .requestMatchers("/api/orders/*/status", "/api/orders/*/details/*", "/api/orders/*/images/*",
                        "/api/support-requests/*/respond").hasRole("STAFF")
                // Shipper bấm đi / lấy xong / giao xong / hụt; quầy và quản lý chỉ xem lượt
                .requestMatchers(HttpMethod.PUT, "/api/delivery-assignments/*/*").hasRole("SHIPPER")
                .requestMatchers("/api/delivery-assignments/**").hasAnyRole("ADMIN", "STAFF", "SHIPPER")
                // Còn lại của /api: phải đăng nhập (controller kiểm thêm quyền sở hữu)
                .requestMatchers("/api/**").authenticated()
                .anyRequest().permitAll());
        return http.build();
    }

        @Bean
        public SecurityFilterChain filterChain(HttpSecurity http, SecurityContextRepository repo,
                        AccountService accountService, ObjectMapper objectMapper) throws Exception {
                http
                                // Tài khoản bị khoá / đổi vai trò thì phiên đang mở mất hiệu lực ngay
                                .addFilterAfter(new ActiveAccountFilter(accountService, objectMapper),
                                                SecurityContextHolderFilter.class)
                                // API JSON dùng cookie SameSite=Lax (application.properties) nên trang lạ không
                                // gửi kèm được cookie khi POST
                                .csrf(c -> c.disable())
                                .cors(Customizer.withDefaults()) // dùng cấu hình CORS trong WebConfig
                                .httpBasic(b -> b.disable()).formLogin(f -> f.disable()).logout(l -> l.disable())
                                .securityContext(s -> s.securityContextRepository(repo))
                                // Chưa đăng nhập -> 401, sai vai trò -> 403; câu báo tiếng Việt như các lỗi
                                // khác
                                .exceptionHandling(e -> e
                                                .authenticationEntryPoint((req, res, ex) -> write(res, 401,
                                                                "Bạn cần đăng nhập để làm việc này.", objectMapper))
                                                .accessDeniedHandler((req, res, ex) -> write(res, 403,
                                                                "Tài khoản của bạn không có quyền làm việc này.",
                                                                objectMapper)))
                                .authorizeHttpRequests(a -> a
                                                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                                                // Công khai
                                                .requestMatchers("/swagger-ui/**", "/swagger-ui.html",
                                                                "/v3/api-docs/**")
                                                .permitAll()
                                                .requestMatchers("/api", "/api/auth", "/api/auth/login",
                                                                "/api/auth/register", "/api/auth/logout")
                                                .permitAll()
                                                .requestMatchers(HttpMethod.GET, "/api/services/**",
                                                                "/api/service-categories/**", "/api/promotions/active",
                                                                "/api/delivery-areas/**", "/api/delivery-sessions/**",
                                                                "/api/reviews/service/**",
                                                                "/api/orders/lookup", "/api/recommendations",
                                                                "/api/payment/vnpay-return")
                                                .permitAll()
                                                .requestMatchers(HttpMethod.POST, "/api/chat", "/api/events")
                                                .permitAll()
                                                // Chỉ quản lý
                                                .requestMatchers("/api/reports/**").hasRole("ADMIN")
                                                .requestMatchers(HttpMethod.GET, "/api/users", "/api/reviews",
                                                                "/api/promotions", "/api/promotions/*")
                                                .hasRole("ADMIN")
                                                .requestMatchers("/api/reviews/*/toggle-hidden").hasRole("ADMIN")
                                                .requestMatchers(HttpMethod.POST, ADMIN_EDIT).hasRole("ADMIN")
                                                .requestMatchers(HttpMethod.PUT, ADMIN_EDIT).hasRole("ADMIN")
                                                .requestMatchers(HttpMethod.DELETE, ADMIN_EDIT).hasRole("ADMIN")
                                                .requestMatchers(HttpMethod.POST, "/api/customers").hasRole("ADMIN")
                                                .requestMatchers(HttpMethod.PUT, "/api/customers/*").hasRole("ADMIN")
                                                .requestMatchers(HttpMethod.DELETE, "/api/customers/*").hasRole("ADMIN")
                                                // Xem danh sách: quầy + quản lý (quản lý cần cho Quản lý khách hàng,
                                                // Tra cứu, Giao nhận)
                                                .requestMatchers(HttpMethod.GET, "/api/customers", "/api/orders",
                                                                "/api/payment-methods/**", "/api/employees/**")
                                                .hasAnyRole("ADMIN", "STAFF")
                                                // Việc của nhân viên quầy (sơ đồ use case: Tạo đơn tại quầy, Quản lý
                                                // đơn hàng gồm thu tiền và phân công ship,
                                                // Xử lý yêu cầu hỗ trợ). Quản lý không làm thay
                                                .requestMatchers(HttpMethod.GET, "/api/support-requests")
                                                .hasRole("STAFF")
                                                .requestMatchers(HttpMethod.POST, "/api/orders/counter",
                                                                "/api/orders/*/details", "/api/orders/*/images",
                                                                "/api/payments", "/api/delivery-assignments")
                                                .hasRole("STAFF")
                                                .requestMatchers("/api/orders/*/status", "/api/orders/*/details/*",
                                                                "/api/orders/*/images/*",
                                                                "/api/support-requests/*/respond")
                                                .hasRole("STAFF")
                                                // Shipper bấm đi / lấy xong / giao xong / hụt; quầy và quản lý chỉ xem
                                                // lượt
                                                .requestMatchers(HttpMethod.PUT, "/api/delivery-assignments/*/*")
                                                .hasRole("SHIPPER")
                                                .requestMatchers("/api/delivery-assignments/**")
                                                .hasAnyRole("ADMIN", "STAFF", "SHIPPER")
                                                // Còn lại của /api: phải đăng nhập (controller kiểm thêm quyền sở hữu)
                                                .requestMatchers("/api/**").authenticated()
                                                .anyRequest().permitAll());
                return http.build();
        }

        private static void write(HttpServletResponse res, int status, String message) throws IOException {
                res.setStatus(status);
                res.setContentType("text/plain;charset=UTF-8");
                res.getWriter().write(message);
        }
}
