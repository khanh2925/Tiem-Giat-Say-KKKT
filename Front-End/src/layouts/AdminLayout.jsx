import { useEffect, useState } from 'react';
import { NavLink, Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import Icon from '../components/common/Icon';
import { useAuth, useBase } from '../context/AuthContext';
import { ROLE_LABEL } from '../constants/status';
import { initials } from '../utils/format';
import './AdminLayout.css';

// Menu bên trái cho quản lý, nhân viên quầy và shipper (cùng một khung, khác số mục).
// Nhân viên (STAFF) chỉ thấy nhóm Vận hành + Hỗ trợ; quản lý (ADMIN) thấy hết; shipper chỉ có việc giao nhận.
// Trên điện thoại menu gập lại, bấm nút ☰ ở thanh trên cùng để mở.
const SHIPPER_MENU = [{ group: 'Giao nhận', items: [{ to: '/shipper', icon: 'truck', label: 'Việc giao nhận' }] }];

const MENU = [
  { group: 'Vận hành', items: [
    { to: '/don-hang', icon: 'orders', label: 'Đơn hàng' },
    { to: '/giao-nhan', icon: 'truck', label: 'Giao nhận', admin: true },
    { to: '/tra-cuu', icon: 'search', label: 'Tra cứu' },
    { to: '/hom-nay', icon: 'camera', label: 'Kiểm đồ hôm nay' }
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
  const isShipper = user?.roleName === 'SHIPPER';
  const workBase = useBase();
  const base = isShipper ? '' : workBase;   // '/admin', '/employee' (shipper dùng đường dẫn tuyệt đối)
  const menu = isShipper ? SHIPPER_MENU : MENU.filter(g => isAdmin || !g.admin);
  const home = isShipper ? '/shipper' : base + (isAdmin ? '/bao-cao' : '/don-hang');

  // Ngăn kéo menu trên điện thoại: mở bằng ☰, tự đóng khi chuyển trang
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setMenuOpen(false), [location.pathname]);

  return (
    <div className={'admin' + (menuOpen ? ' menu-open' : '')}>
      <header className="topbar">
        <button type="button" className="btn btn-quiet btn-sm" aria-label="Mở menu" onClick={() => setMenuOpen(true)}>
          <Icon name="menu" size={22} />
        </button>
        <Link to={home} className="row" style={{ textDecoration: 'none', color: 'var(--ink)' }}>
          <span className="logo-box"><Icon name="logo" size={16} /></span><strong>KKKT</strong>
        </Link>
        <span className="spacer" />
      </header>
      <div className="side-back" onClick={() => setMenuOpen(false)} />

      <nav className="side" aria-label="Menu chính">
        <Link to={home} className="side-logo">
          <span className="logo-box"><Icon name="logo" size={20} /></span>
          <span><strong>KKKT</strong><small>Tiệm giặt sấy · Gò Vấp</small></span>
        </Link>
        {!isShipper && (
          <Link to={base + '/tao-don'} className="btn btn-action" style={{ marginBottom: 10 }}>
            <Icon name="plus" size={16} stroke={2.4} />Tạo đơn tại quầy
          </Link>
        )}

        {menu.map(g => (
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
