import { useEffect, useState } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { Button, Drawer, Flex, Grid, Layout, Menu, Typography } from 'antd';
import Icon from '../components/common/Icon';
import { Brand, NameAvatar } from '../components/common/ui';
import { useAuth, useBase } from '../context/AuthContext';
import { ROLE_LABEL } from '../constants/status';

import './AdminLayout.css';

// Menu bên trái cho quản lý, nhân viên quầy và shipper (cùng một khung, khác số mục).
// Mỗi vai trò chỉ thấy việc của mình (theo sơ đồ use case): staff = mục chỉ nhân viên quầy, admin = mục chỉ quản lý, không đánh dấu = cả hai.
// Nhân viên: đơn hàng, phân công giao nhận, tra cứu, kiểm đồ, hỗ trợ. Quản lý: giao nhận (khu vực, buổi), tra cứu, danh mục, khách, đánh giá, nhân viên, báo cáo.
// Màn ≤ 992px menu gập thành ngăn kéo, mở bằng nút ☰ ở thanh trên cùng.
const SHIPPER_MENU = [{ group: 'Giao nhận', items: [{ to: '/shipper', icon: 'truck', label: 'Việc giao nhận' }] }];

const MENU = [
  { group: 'Vận hành', items: [
    { to: '/don-hang', icon: 'orders', label: 'Đơn hàng', staff: true },
    { to: '/giao-nhan', icon: 'truck', label: 'Giao nhận' },
    { to: '/tra-cuu', icon: 'search', label: 'Tra cứu' },
    { to: '/hom-nay', icon: 'camera', label: 'Kiểm đồ hôm nay', staff: true }
  ] },
  { group: 'Danh mục', admin: true, items: [
    { to: '/dich-vu', icon: 'shirt', label: 'Dịch vụ' },
    { to: '/khuyen-mai', icon: 'tag', label: 'Khuyến mãi' },
    { to: '/thanh-toan', icon: 'card', label: 'Thanh toán' }
  ] },
  { group: 'Khách & phản hồi', items: [
    { to: '/khach-hang', icon: 'users', label: 'Khách hàng', admin: true },
    { to: '/danh-gia', icon: 'star', label: 'Đánh giá', admin: true },
    { to: '/ho-tro', icon: 'help', label: 'Hỗ trợ', staff: true }
  ] },
  { group: 'Quản trị', admin: true, items: [
    { to: '/nhan-vien', icon: 'shield', label: 'Nhân viên' },
    { to: '/bao-cao', icon: 'chart', label: 'Báo cáo' }
  ] }
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const wide = Grid.useBreakpoint().lg;
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const isAdmin = user?.roleName === 'ADMIN';
  const isShipper = user?.roleName === 'SHIPPER';
  const workBase = useBase();
  const base = isShipper ? '' : workBase;   // '/admin', '/employee' (shipper dùng đường dẫn tuyệt đối)
  const home = isShipper ? '/shipper' : base + (isAdmin ? '/bao-cao' : '/don-hang');

  // Mục menu theo vai trò; mục đang mở = mục có đường dẫn khớp đầu đường dẫn hiện tại (vd /admin/don-hang/12 -> Đơn hàng)
  const mine = (x) => (isAdmin ? !x.staff : !x.admin);
  const groups = (isShipper ? SHIPPER_MENU : MENU.filter(mine)).map(g => ({
    type: 'group', label: g.group,
    children: g.items.filter(mine).map(i => ({ key: base + i.to, icon: <Icon name={i.icon} size={18} />, label: i.label }))
  })).filter(g => g.children.length);
  const selected = groups.flatMap(g => g.children).map(i => i.key).filter(k => pathname.startsWith(k)).sort((a, b) => b.length - a.length)[0];

  const side = (
    <Flex vertical style={{ height: '100%' }}>
      <Link to={home} className="side-logo" aria-label="KKKT, về trang đầu"><Brand /></Link>
      {!isShipper && !isAdmin && (
        <div style={{ padding: '0 16px 8px' }}>
          <Button block icon={<Icon name="plus" size={16} />} onClick={() => navigate(base + '/tao-don')}>Tạo đơn tại quầy</Button>
        </div>
      )}
      <Menu mode="inline" items={groups} selectedKeys={selected ? [selected] : []} onClick={({ key }) => navigate(key)} style={{ border: 0, flex: 1, overflowY: 'auto' }} />
      <Flex align="center" gap={10} className="side-user">
        <NameAvatar name={user?.name} />
        <Flex vertical style={{ flex: 1, minWidth: 0 }}>
          <Typography.Text strong ellipsis>{user?.name}</Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>{ROLE_LABEL[user?.roleName]}</Typography.Text>
        </Flex>
        <Button type="text" danger aria-label="Đăng xuất" title="Đăng xuất" icon={<Icon name="logout" size={18} />} onClick={() => { logout(); navigate('/dang-nhap'); }} />
      </Flex>
    </Flex>
  );

  return (
    <Layout className="admin">
      {wide
        ? <Layout.Sider width={248} className="side" theme="light">{side}</Layout.Sider>
        : <Drawer open={open} onClose={() => setOpen(false)} placement="left" width={264} closable={false} styles={{ body: { padding: 0 } }}>{side}</Drawer>}
      <Layout.Content className="admin-main">
        {!wide && (
          <header className="topbar">
            <Button type="text" aria-label="Mở menu" icon={<Icon name="menu" size={22} />} onClick={() => setOpen(true)} />
            <Link to={home} className="topbar-logo"><Brand size="sm" /></Link>
          </header>
        )}
        <Outlet />
      </Layout.Content>
    </Layout>
  );
}
