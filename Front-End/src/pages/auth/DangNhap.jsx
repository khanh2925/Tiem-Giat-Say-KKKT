import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import { ErrorBox } from '../../components/common/ui';
import { useAuth, homeOf } from '../../context/AuthContext';
import './DangNhap.css';

const POINTS = [
  { icon: 'orders', text: 'Tiếp nhận tại quầy & xử lý đơn đặt lịch trực tuyến đồng bộ thời gian thực' },
  { icon: 'camera', text: 'Kiểm đồ minh bạch: cân ký, đếm món và lưu trữ ảnh chụp hiện trạng trước khi giặt' },
  { icon: 'truck', text: 'Điều phối shipper theo khu vực, ca giao nhận và đối soát doanh thu tự động' }
];

// Tài khoản demo: bấm 1 chạm để điền sẵn tài khoản & mật khẩu (123456) theo từng vai trò
const DEMO_ACCOUNTS = [
  { role: 'Quản lý (Admin)', email: 'admin@kkkt.vn', icon: 'shield' },
  { role: 'Nhân viên quầy', email: 'quay@kkkt.vn', icon: 'store' },
  { role: 'Giao nhận (Shipper)', email: 'ship@kkkt.vn', icon: 'truck' }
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
        <h1>Hệ thống điều hành tiệm giặt sấy.</h1>
        <p className="lead">Không gian làm việc tập trung dành cho quản lý, nhân viên quầy và đội ngũ giao nhận trong ngày.</p>
        <ul className="auth-points">
          {POINTS.map(p => (
            <li key={p.icon}><span className="ic"><Icon name={p.icon} size={16} /></span>{p.text}</li>
          ))}
        </ul>
      </section>

      <section className="auth-side">
        <form onSubmit={submit} className="card auth-card">
          <div>
            <h2>Đăng nhập nội bộ</h2>
            <p className="small muted auth-sub">Dành cho quản lý, nhân viên quầy và nhân viên giao nhận.</p>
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
            <span className="xs muted b">Chọn nhanh tài khoản dùng thử (mật khẩu: 123456)</span>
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
            {loading ? 'Đang đăng nhập…' : 'Vào ca làm việc'}
          </button>
          <p className="small muted auth-note">
            Bạn là khách hàng? <Link to="/khach/dang-nhap" className="b">Đăng nhập đặt lịch giặt</Link>
          </p>
        </form>
      </section>
    </div>
  );
}
