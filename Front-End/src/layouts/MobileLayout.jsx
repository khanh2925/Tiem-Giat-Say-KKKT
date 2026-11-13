import { Outlet, useNavigate } from 'react-router-dom';
import Icon from '../components/common/Icon';
import { useAuth } from '../context/AuthContext';

// Khung cho màn nhân viên dùng trên điện thoại (kiểm đồ, shipper): cột hẹp, thanh trên gọn
export default function MobileLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div style={{ minHeight: '100vh', background: 'var(--grad-page)' }}>
      <div style={{ maxWidth: 480, margin: '0 auto', minHeight: '100vh', background: 'var(--paper)', display: 'flex', flexDirection: 'column' }}>
        <header className="row" style={{ padding: '10px 16px', background: 'var(--surface)', borderBottom: '1px solid var(--rule)', position: 'sticky', top: 0, zIndex: 10 }}>
          <span className="logo-box" style={{ width: 30, height: 30 }}><Icon name="logo" size={16} /></span>
          <strong>KKKT</strong>
          <span className="spacer" />
          <span className="small muted">{user?.name}</span>
          <button className="btn btn-quiet btn-sm" aria-label="Đăng xuất" onClick={() => { logout(); navigate('/dang-nhap'); }}>
            <Icon name="logout" size={16} />
          </button>
        </header>
        <main style={{ flex: 1, padding: 16 }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
