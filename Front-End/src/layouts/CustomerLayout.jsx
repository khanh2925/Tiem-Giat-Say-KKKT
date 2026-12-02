import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import { Button, Dropdown } from 'antd';
import Icon from '../components/common/Icon';
import { Brand, NameAvatar } from '../components/common/ui';
import ChatWidget from '../components/customer/ChatWidget';
import { useAuth, homeOf } from '../context/AuthContext';

import './CustomerLayout.css';

// Khung trang khách: máy tính có thanh menu trên, điện thoại có thanh tab dưới đáy.
// Cùng một trang, chỉ khác cách hiển thị (CSS @media trong CustomerLayout.css).
const NAV = [
  { to: '/', icon: 'home', label: 'Dịch vụ & bảng giá', short: 'Trang chủ', end: true },
  { to: '/khuyen-mai', icon: 'tag', label: 'Khuyến mãi', desktopOnly: true },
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
  // Menu xổ xuống dưới tên khách
  const meMenu = [
    { key: '/tai-khoan', icon: <Icon name="user" size={16} />, label: 'Tài khoản' },
    { key: '/don-cua-toi', icon: <Icon name="orders" size={16} />, label: 'Đơn của tôi' },
    { key: '/danh-gia', icon: <Icon name="star" size={16} />, label: 'Đánh giá đơn' },
    { type: 'divider' },
    { key: 'logout', icon: <Icon name="logout" size={16} />, label: 'Đăng xuất', danger: true }
  ];

  return (
    <div className="cus">
      <header className="cus-head">
        <div className="cus-wrap">
          <Link to="/" className="cus-logo" aria-label="KKKT, về trang chủ"><Brand /></Link>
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
              <Dropdown trigger={['click']} placement="bottomRight" menu={{ items: meMenu, onClick: ({ key }) => (key === 'logout' ? doLogout() : navigate(key)) }}>
                <Button type="text" className="cus-me" icon={<NameAvatar size={30} name={me.name} />}>
                  <strong className="small">{me.name}</strong><Icon name="down" size={14} />
                </Button>
              </Dropdown>
            )}
            {/* Nhân viên đang đăng nhập mà mở trang khách: cho lối quay về trang làm việc */}
            {user && !me && <Button size="small" onClick={() => navigate(homeOf(user))}>Vào trang làm việc</Button>}
            {user && !me && <Button size="small" type="text" onClick={doLogout}>Đăng xuất</Button>}
            {!user && <Button size="small" onClick={() => navigate('/khach/dang-nhap')}>Đăng nhập</Button>}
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
