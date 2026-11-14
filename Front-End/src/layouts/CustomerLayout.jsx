import { useEffect, useState } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import Icon from '../components/common/Icon';
import ChatWidget from '../components/customer/ChatWidget';
import { useAuth, homeOf } from '../context/AuthContext';
import { initials } from '../utils/format';
import './CustomerLayout.css';

// Khung trang khách: máy tính có thanh menu trên, điện thoại có thanh tab dưới đáy.
// Cùng một trang, chỉ khác cách hiển thị (CSS @media trong CustomerLayout.css).
const NAV = [
  { to: '/', icon: 'home', label: 'Dịch vụ & bảng giá', short: 'Trang chủ', end: true },
  { to: '/gio-hang', icon: 'bag', label: 'Giỏ', short: 'Giỏ', mobileOnly: true },
  { to: '/dat-lich', icon: 'clock', label: 'Đặt lịch lấy đồ', desktopOnly: true },
  { to: '/don-cua-toi', icon: 'orders', label: 'Đơn của tôi', short: 'Đơn hàng' },
  { to: '/ho-tro', icon: 'help', label: 'Hỗ trợ', short: 'Hỗ trợ' },
  { to: '/tai-khoan', icon: 'user', label: 'Tài khoản', short: 'Tài khoản', mobileOnly: true }
];

export default function CustomerLayout() {
  const { user, logout } = useAuth();
  const me = user?.roleName === 'CUSTOMER' ? user : null;
  const navigate = useNavigate();
  const doLogout = () => { logout(); navigate('/'); };
  const [menu, setMenu] = useState(false);   // menu xổ xuống dưới tên khách

  // Menu đang mở: bấm bất kỳ đâu (kể cả 1 mục trong menu) thì đóng lại
  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(false);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [menu]);

  return (
    <div className="cus">
      <header className="cus-head">
        <div className="cus-wrap">
          <Link to="/" className="cus-logo">
            <span className="logo-box"><Icon name="logo" size={18} /></span>
            <span><strong>KKKT</strong><small>Giặt sấy · Gò Vấp</small></span>
          </Link>
          <nav className="cus-nav" aria-label="Trang khách hàng">
            {NAV.filter(n => !n.mobileOnly).map(n => (
              <NavLink key={n.to} to={n.to} end={n.end}>{n.label}</NavLink>
            ))}
          </nav>
          <span className="cus-right">
            <span className="small muted cus-hotline"><Icon name="phone" size={14} />Hotline 0909 686 868</span>
            <Link to="/gio-hang" className="icon-btn" aria-label="Giỏ dịch vụ"><Icon name="bag" /></Link>
            {/* Khách: bấm tên để mở menu Tài khoản / Đơn của tôi / Đăng xuất */}
            {me && (
              <span className="cus-menu">
                <button type="button" className="cus-me" aria-expanded={menu} onClick={e => { e.stopPropagation(); setMenu(!menu); }}>
                  <span className="avatar">{initials(me.name)}</span>
                  <strong className="small">{me.name}</strong>
                  <Icon name="down" size={14} />
                </button>
                {menu && (
                  <span className="cus-drop card">
                    <Link to="/tai-khoan"><Icon name="user" size={16} />Tài khoản</Link>
                    <Link to="/don-cua-toi"><Icon name="orders" size={16} />Đơn của tôi</Link>
                    <Link to="/danh-gia"><Icon name="star" size={16} />Đánh giá đơn</Link>
                    <button type="button" className="cus-logout" onClick={doLogout}><Icon name="logout" size={16} />Đăng xuất</button>
                  </span>
                )}
              </span>
            )}
            {/* Nhân viên đang đăng nhập mà mở trang khách: cho lối quay về trang làm việc */}
            {user && !me && <Link to={homeOf(user)} className="btn btn-sm">Vào trang làm việc</Link>}
            {user && !me && <button type="button" className="btn btn-sm btn-quiet" onClick={doLogout}>Đăng xuất</button>}
            {!user && <Link to="/khach/dang-nhap" className="btn btn-sm">Đăng nhập</Link>}
          </span>
        </div>
      </header>

      <main className="cus-main">
        <Outlet />
      </main>

      <nav className="cus-tabbar" aria-label="Điều hướng chính">
        {NAV.filter(n => !n.desktopOnly).map(n => (
          <NavLink key={n.to} to={n.to} end={n.end}>
            <Icon name={n.icon} size={22} />{n.short}
          </NavLink>
        ))}
      </nav>

      <ChatWidget />
    </div>
  );
}
