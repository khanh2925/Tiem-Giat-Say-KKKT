import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import Icon from '../components/common/Icon';
import { useAuth, useBase } from '../context/AuthContext';
import { ROLE_LABEL } from '../constants/status';
import { initials } from '../utils/format';
import './AdminLayout.css';

// Menu bên trái cho nhân viên quầy và quản lý.
// Nhân viên (STAFF) chỉ thấy nhóm Vận hành; quản lý (ADMIN) thấy hết.
const MENU = [
  { group: 'Vận hành', items: [
    { to: '/don-hang', icon: 'orders', label: 'Đơn hàng' },
    { to: '/giao-nhan', icon: 'truck', label: 'Giao nhận', admin: true },
    { to: '/tra-cuu', icon: 'search', label: 'Tra cứu' },
    { to: '/hom-nay', icon: 'camera', label: 'Kiểm đồ (điện thoại)' }
  ] },
  { group: 'Danh mục', admin: true, items: [
    { to: '/dich-vu', icon: 'shirt', label: 'Dịch vụ' },
    { to: '/khuyen-mai', icon: 'tag', label: 'Khuyến mãi' },
    { to: '/thanh-toan', icon: 'card', label: 'Thanh toán' }
  ] },
  { group: 'Khách & phản hồi', items: [
    { to: '/khach-hang', icon: 'users', label: 'Khách hàng', admin: true },
    { to: '/danh-gia', icon: 'star', label: 'Đánh giá', admin: true },
    { to: '/ho-tro', icon: 'help', label: 'Hỗ trợ' }
  ] },
  { group: 'Quản trị', admin: true, items: [
    { to: '/nhan-vien', icon: 'shield', label: 'Nhân viên' },
    { to: '/bao-cao', icon: 'chart', label: 'Báo cáo' }
  ] }
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.roleName === 'ADMIN';
  const base = useBase();   // '/admin' hoặc '/employee'

  return (
    <div className="admin">
      <nav className="side" aria-label="Menu chính">
        <Link to={base + (isAdmin ? '/bao-cao' : '/don-hang')} className="side-logo">
          <span className="logo-box"><Icon name="logo" size={20} /></span>
          <span><strong>KKKT</strong><small>Tiệm giặt sấy · Gò Vấp</small></span>
        </Link>
        <Link to={base + '/tao-don'} className="btn btn-primary" style={{ marginBottom: 8 }}>
          <Icon name="plus" size={16} stroke={2.4} />Tạo đơn tại quầy
        </Link>

        {MENU.filter(g => isAdmin || !g.admin).map(g => (
          <div key={g.group}>
            <div className="side-group">{g.group}</div>
            {g.items.filter(i => isAdmin || !i.admin).map(i => (
              <NavLink key={i.to} to={base + i.to} className="side-link">
                <Icon name={i.icon} />{i.label}
              </NavLink>
            ))}
          </div>
        ))}

        <div className="side-user">
          <div className="row">
            <span className="avatar">{initials(user?.name)}</span>
            <span className="side-user-name">
              <strong>{user?.name}</strong>
              <small>{ROLE_LABEL[user?.roleName]}</small>
            </span>
          </div>
          <button type="button" className="btn btn-sm btn-quiet side-logout" onClick={() => { logout(); navigate('/dang-nhap'); }}>
            <Icon name="logout" size={16} />Đăng xuất
          </button>
        </div>
      </nav>

      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}
