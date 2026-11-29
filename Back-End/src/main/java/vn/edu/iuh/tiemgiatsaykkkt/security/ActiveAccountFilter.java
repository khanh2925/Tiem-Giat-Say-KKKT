package vn.edu.iuh.tiemgiatsaykkkt.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;
import vn.edu.iuh.tiemgiatsaykkkt.services.AccountService;

import java.io.IOException;
import java.util.Objects;

// Mỗi request đã đăng nhập: kiểm lại tài khoản trong DB. Bị khoá hoặc quản lý đổi vai trò thì phiên cũ hết hiệu lực ngay,
// người dùng phải đăng nhập lại (không chờ tới lúc phiên tự hết hạn)
public class ActiveAccountFilter extends OncePerRequestFilter {

    private final AccountService accountService;
    private final CurrentUser me = new CurrentUser();

    public ActiveAccountFilter(AccountService accountService) {
        this.accountService = accountService;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        Long id = me.id();
        if (id != null && !Objects.equals(accountService.currentRole(id), me.role())) {
            SecurityContextHolder.clearContext();
            HttpSession session = req.getSession(false);
            if (session != null) session.invalidate();
            res.setStatus(401);
            res.setContentType("text/plain;charset=UTF-8");
            res.getWriter().write("Tài khoản đã bị khoá hoặc đổi quyền, vui lòng đăng nhập lại.");
            return;
        }
        chain.doFilter(req, res);
    }
}
