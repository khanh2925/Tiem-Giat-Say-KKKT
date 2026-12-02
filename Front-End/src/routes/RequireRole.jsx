import { Navigate, Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, homeOf } from '../context/AuthContext';
import { ROLE_LABEL } from '../constants/status';

// Chặn trang theo vai trò.
// - Chưa đăng nhập: chuyển tới trang đăng nhập (nhớ trang cũ để đăng nhập xong quay lại).
// - Đã đăng nhập nhưng sai vai trò (vd nhân viên mở trang đặt lịch của khách): báo rõ, không đá văng.
export default function RequireRole({ roles, loginPath = '/dang-nhap' }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!user) return <Navigate to={loginPath} state={{ from: location.pathname + location.search }} replace />;
  if (roles.includes(user.roleName)) return <Outlet />;

  const forCustomer = roles.includes('CUSTOMER');
  return (
    <div className="card card-pad col" style={{ maxWidth: 520, margin: '48px auto', gap: 12, textAlign: 'center' }}>
      <h2>{forCustomer ? 'Trang này dành cho khách hàng' : 'Bạn không có quyền vào trang này'}</h2>
      <p className="muted">
        Bạn đang đăng nhập bằng tài khoản {ROLE_LABEL[user.roleName]?.toLowerCase()} <b>{user.name}</b>.
        {forCustomer ? ' Muốn đặt lịch, xem đơn hay giỏ thì đăng nhập bằng tài khoản khách.' : ''}
      </p>
      <div className="row" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
        <Link to={homeOf(user)} className="btn btn-primary">Về trang của tôi</Link>
        <button type="button" className="btn" onClick={() => { logout(); navigate(loginPath); }}>
          Đăng xuất, đăng nhập tài khoản khác
        </button>
      </div>
    </div>
  );
}
