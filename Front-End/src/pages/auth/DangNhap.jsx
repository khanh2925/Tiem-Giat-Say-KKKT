import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import { ErrorBox } from '../../components/common/ui';
import { useAuth, homeOf } from '../../context/AuthContext';
import './DangNhap.css';

// Tài khoản demo: bấm 1 chạm để điền sẵn tài khoản & mật khẩu (123456) theo từng vai trò
const DEMO_ACCOUNTS = [
  { role: 'Quản lý', email: 'admin@kkkt.vn', icon: 'shield' },
  { role: 'Nhân viên quầy', email: 'quay@kkkt.vn', icon: 'store' },
  { role: 'Shipper', email: 'ship@kkkt.vn', icon: 'truck' }
];

// Đăng nhập cho nhân viên quầy, quản lý, shipper
export default function DangNhap() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const fillDemo = (email) => {
    setUsername(email);
    setPassword('123456');
    setError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!username.trim()) return setError('Nhập số điện thoại hoặc email.');
    if (!password) return setError('Nhập mật khẩu.');
    setLoading(true);
    try {
      const user = await login(username.trim(), password);
      // Khách hàng lỡ vào trang này thì đưa về trang chủ khách
      navigate(user.roleName === 'CUSTOMER' ? '/' : homeOf(user));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth">
      <section className="auth-intro">
        <Link to="/" className="auth-logo">
          <span className="auth-box"><Icon name="logo" size={22} /></span>
          <span><strong>KKKT</strong><small>Tiệm giặt sấy, 45 Lê Đức Thọ, Gò Vấp</small></span>
        </Link>
        <h1>Trang làm việc của tiệm</h1>
        <p className="lead">Nhận đồ, kiểm đồ, điều phối giao nhận trong ngày.</p>
      </section>

      <section className="auth-side">
        <form onSubmit={submit} className="card auth-card">
          <div>
            <h2>Đăng nhập</h2>
            <p className="small muted auth-sub">Dành cho nhân viên quầy, quản lý và shipper.</p>
          </div>
          <div>
            <label className="lbl" htmlFor="user">Số điện thoại hoặc email</label>
            <input id="user" className="in" value={username} autoComplete="username" placeholder="VD: admin@kkkt.vn"
              onChange={(e) => { setUsername(e.target.value); setError(''); }} />
          </div>
          <div>
            <div className="auth-pw">
              <label className="lbl" htmlFor="pass">Mật khẩu</label>
              <button type="button" className="link-btn" onClick={() => setShowPass(!showPass)}>{showPass ? 'Ẩn' : 'Hiện'}</button>
            </div>
            <input id="pass" className="in" type={showPass ? 'text' : 'password'} value={password}
              autoComplete="current-password" placeholder="Ít nhất 6 ký tự"
              onChange={(e) => { setPassword(e.target.value); setError(''); }} />
          </div>

          <div className="auth-demo-box">
            <span className="xs muted b">Tài khoản dùng thử (mật khẩu 123456)</span>
            <div className="auth-demo-pills">
              {DEMO_ACCOUNTS.map(acc => (
                <button
                  key={acc.email}
                  type="button"
                  className={'auth-demo-pill' + (username === acc.email ? ' on' : '')}
                  onClick={() => fillDemo(acc.email)}
                >
                  <Icon name={acc.icon} size={14} />
                  <span>
                    <strong>{acc.role}</strong>
                    <small>{acc.email}</small>
                  </span>
                </button>
              ))}
            </div>
          </div>

          <ErrorBox text={error} />
          <button type="submit" className="btn btn-primary btn-lg btn-wide" disabled={loading}>
            {loading ? 'Đang đăng nhập…' : 'Đăng nhập'}
          </button>
          <p className="small muted auth-note">
            Bạn là khách hàng? <Link to="/khach/dang-nhap" className="b">Đặt lịch giặt</Link>
          </p>
        </form>
      </section>
    </div>
  );
}
