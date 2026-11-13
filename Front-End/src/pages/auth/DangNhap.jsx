import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import { useAuth, homeOf } from '../../context/AuthContext';
import './DangNhap.css';

// Tài khoản demo: bấm để điền sẵn email (mật khẩu tự nhập)
const DEMO_EMAILS = ['quay@kkkt.vn', 'admin@kkkt.vn', 'ship@kkkt.vn'];

// Đăng nhập cho nhân viên quầy, quản lý, shipper
export default function DangNhap() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) { setError('Nhập đủ email hoặc SĐT và mật khẩu.'); return; }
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
        <Link to="/" className="auth-logo" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
          <span className="row" style={{ gap: 10 }}>
            <span className="box"><Icon name="logo" size={22} /></span><strong>KKKT</strong>
          </span>
          <small className="small muted">Tiệm giặt sấy, 45 Lê Đức Thọ, Gò Vấp</small>
        </Link>
        <h1>Giặt sạch, ủi phẳng, giao lại tận cửa.</h1>
        <p className="lead">Trang làm việc của tiệm: nhận đồ, kiểm đồ, điều phối giao nhận trong ngày.</p>
      </section>

      <section className="auth-side">
        <form onSubmit={submit} className="card auth-card">
          <h2>Đăng nhập</h2>
          <div>
            <label className="lbl" htmlFor="user">Email hoặc số điện thoại</label>
            <input id="user" className="in" value={username} autoComplete="username" placeholder="0912 345 678"
              onChange={(e) => { setUsername(e.target.value); setError(''); }} />
          </div>
          <div>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <label className="lbl" htmlFor="pass">Mật khẩu</label>
              <button type="button" className="link-btn" onClick={() => setShowPass(!showPass)}>{showPass ? 'Ẩn' : 'Hiện'}</button>
            </div>
            <input id="pass" className="in" type={showPass ? 'text' : 'password'} value={password}
              autoComplete="current-password" placeholder="Ít nhất 6 ký tự" aria-invalid={!!error}
              onChange={(e) => { setPassword(e.target.value); setError(''); }} />
            {error && <p role="alert" className="err" style={{ marginTop: 8 }}>{error}</p>}
          </div>
          <button type="submit" className="btn btn-primary btn-lg btn-wide" disabled={loading}>
            {loading ? 'Đang đăng nhập…' : 'Đăng nhập'}
          </button>
          <p className="small muted" style={{ textAlign: 'center' }}>
            Bạn là khách hàng? <Link to="/khach/dang-nhap" className="b">Đặt lịch giặt</Link>
          </p>
        </form>

        <p className="small muted row" style={{ flexWrap: 'wrap', gap: '4px 8px' }}>
          Tài khoản demo
          {DEMO_EMAILS.map(email => (
            <button key={email} type="button" className="link-btn ul" onClick={() => { setUsername(email); setError(''); }}>{email}</button>
          ))}
        </p>
      </section>
    </div>
  );
}
