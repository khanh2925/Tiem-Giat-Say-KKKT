import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import Icon from '../components/common/Icon';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABEL } from '../constants/status';
import { initials } from '../utils/format';
import './AdminLayout.css';

// Menu bên trái cho nhân viên quầy và quản lý.
// Nhân viên (STAFF) chỉ thấy nhóm Vận hành; quản lý (ADMIN) thấy hết.
const MENU = [
  { group: 'Vận hành', items: [
    { to: '/quan-ly/don-hang', icon: 'orders', label: 'Đơn hàng' },
    { to: '/quan-ly/giao-nhan', icon: 'truck', label: 'Giao nhận', admin: true },
    { to: '/quan-ly/tra-cuu', icon: 'search', label: 'Tra cứu' }
  ] },
  { group: 'Danh mục', admin: true, items: [
    { to: '/quan-ly/dich-vu', icon: 'shirt', label: 'Dịch vụ' },
    { to: '/quan-ly/khuyen-mai', icon: 'tag', label: 'Khuyến mãi' },
    { to: '/quan-ly/thanh-toan', icon: 'card', label: 'Thanh toán' }
  ] },
  { group: 'Khách & phản hồi', items: [
    { to: '/quan-ly/khach-hang', icon: 'users', label: 'Khách hàng', admin: true },
    { to: '/quan-ly/danh-gia', icon: 'star', label: 'Đánh giá', admin: true },
    { to: '/quan-ly/ho-tro', icon: 'help', label: 'Hỗ trợ' }
  ] },
  { group: 'Quản trị', admin: true, items: [
    { to: '/quan-ly/nhan-vien', icon: 'shield', label: 'Nhân viên' },
    { to: '/quan-ly/bao-cao', icon: 'chart', label: 'Báo cáo' }
  ] }
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.roleName === 'ADMIN';

  return (
    <div className="admin">
      <nav className="side" aria-label="Menu chính">
        <Link to="/quan-ly/don-hang" className="side-logo">
          <span className="logo-box"><Icon name="logo" size={20} /></span>
          <span><strong>KKKT</strong><small>Tiệm giặt sấy · Gò Vấp</small></span>
        </Link>
        <Link to="/quan-ly/tao-don" className="btn btn-primary" style={{ marginBottom: 8 }}>
          <Icon name="plus" size={16} stroke={2.4} />Tạo đơn tại quầy
        </Link>

        {MENU.filter(g => isAdmin || !g.admin).map(g => (
          <div key={g.group}>
            <div className="side-group">{g.group}</div>
            {g.items.filter(i => isAdmin || !i.admin).map(i => (
              <NavLink key={i.to} to={i.to} className="side-link">
                <Icon name={i.icon} />{i.label}
              </NavLink>
            ))}
          </div>
        ))}

        <div className="side-user">
          <span className="avatar">{initials(user?.name)}</span>
          <span className="side-user-name">
            <strong>{user?.name}</strong>
            <small>{ROLE_LABEL[user?.roleName]}</small>
          </span>
          <button className="side-logout" aria-label="Đăng xuất" title="Đăng xuất"
            onClick={() => { logout(); navigate('/dang-nhap'); }}>
            <Icon name="logout" size={16} />
          </button>
        </div>
      </nav>

      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}
