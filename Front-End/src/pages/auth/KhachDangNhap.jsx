import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import { ErrorBox } from '../../components/common/ui';
import { api } from '../../services/api';
import { useAuth, homeOf } from '../../context/AuthContext';
import './DangNhap.css';

const POINTS = [
  { icon: 'truck', text: 'Giao nhận ở Phường 4, 5, 6 – Gò Vấp, từ 15.000 đ mỗi lượt' },
  { icon: 'camera', text: 'Đồ được cân, đếm, chụp ảnh trước khi giặt, rồi mới báo giá chính thức' },
  { icon: 'card', text: 'Trả một lần khi nhận lại đồ, quét VietQR' }
];

// Tài khoản khách dùng thử: bấm 1 chạm để điền sẵn (mật khẩu 123456)
const DEMO_CUSTOMERS = [
  { name: 'Nguyễn Văn An', email: 'an@gmail.com' },
  { name: 'Trần Thị Bình', email: 'binh@gmail.com' },
  { name: 'Lê Minh Chi', email: 'chi@gmail.com' }
];

// Đăng nhập / đăng ký của khách hàng. Máy tính và điện thoại dùng chung trang này (CSS tự đổi bố cục)
export default function KhachDangNhap() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('login'); // 'login' | 'register'
  const [form, setForm] = useState({ username: '', name: '', phoneNumber: '', email: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (field) => (e) => { setForm({ ...form, [field]: e.target.value }); setError(''); };
  const switchTab = (t) => { setTab(t); setError(''); };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    // Kiểm tra nhanh trước khi gọi API
    if (tab === 'register') {
      if (!form.name.trim()) return setError('Chưa nhập họ tên.');
      if (!/^0\d{9}$/.test(form.phoneNumber.replace(/\s/g, ''))) return setError('Số điện thoại phải có 10 số, bắt đầu bằng 0.');
      if (!form.email.includes('@')) return setError('Email chưa đúng định dạng.');
    } else if (!form.username.trim()) return setError('Nhập số điện thoại hoặc email.');
    if (form.password.length < 6) return setError('Mật khẩu cần ít nhất 6 ký tự.');

    setLoading(true);
    try {
      if (tab === 'register') {
        // Tạo tài khoản rồi đăng nhập luôn bằng email vừa tạo
        await api.post('/api/auth/register', {
          name: form.name.trim(), phoneNumber: form.phoneNumber.replace(/\s/g, ''),
          email: form.email.trim(), password: form.password
        });
        await login(form.email.trim(), form.password);
        navigate('/');
      } else {
        // Lỡ đăng nhập tài khoản nhân viên ở đây thì vẫn đưa về đúng trang làm việc
        const user = await login(form.username.trim(), form.password);
        navigate(homeOf(user));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const isLogin = tab === 'login';

  return (
    <div className="auth">
      <section className="auth-intro">
        <Link to="/" className="auth-logo">
          <span className="auth-box"><Icon name="logo" size={22} /></span>
          <span><strong>KKKT</strong><small>Tiệm giặt sấy, 45 Lê Đức Thọ, Gò Vấp</small></span>
        </Link>
        <h1>Giặt sạch, ủi phẳng, giao lại tận cửa.</h1>
        <p className="lead">Đặt lịch trên web, shipper của tiệm tới tận nhà lấy đồ và giao lại đúng khung giờ bạn chọn.</p>
        <ul className="auth-points">
          {POINTS.map(p => (
            <li key={p.icon}><span className="ic"><Icon name={p.icon} size={16} /></span>{p.text}</li>
          ))}
        </ul>
      </section>

      <section className="auth-side">
        <form onSubmit={submit} className="card auth-card">
          <div className="auth-seg" role="tablist">
            <button type="button" role="tab" aria-selected={isLogin} className={isLogin ? 'on' : ''} onClick={() => switchTab('login')}>Đăng nhập</button>
            <button type="button" role="tab" aria-selected={!isLogin} className={!isLogin ? 'on' : ''} onClick={() => switchTab('register')}>Đăng ký</button>
          </div>

          {/* Tab Đăng nhập / Đăng ký ở trên đã nói đang làm gì, không cần thêm tiêu đề và câu giới thiệu */}

          {isLogin ? (
            <div>
              <label className="lbl" htmlFor="u">Số điện thoại hoặc email</label>
              <input id="u" className="in" value={form.username} onChange={set('username')} placeholder="VD: 0912 345 678" autoComplete="username" />
            </div>
          ) : (
            <>
              <div>
                <label className="lbl" htmlFor="n">Họ tên</label>
                <input id="n" className="in" value={form.name} onChange={set('name')} placeholder="VD: Phạm Thu Hà" autoComplete="name" />
              </div>
              <div>
                <label className="lbl" htmlFor="p">Số điện thoại</label>
                <input id="p" className="in" type="tel" value={form.phoneNumber} onChange={set('phoneNumber')} placeholder="VD: 0988 777 666" autoComplete="tel" />
              </div>
              <div>
                <label className="lbl" htmlFor="e">Email</label>
                <input id="e" className="in" type="email" value={form.email} onChange={set('email')} placeholder="VD: ha@gmail.com" autoComplete="email" />
              </div>
            </>
          )}

          <div>
            <div className="auth-pw">
              <label className="lbl" htmlFor="pw">Mật khẩu</label>
              <button type="button" className="link-btn" onClick={() => setShowPass(!showPass)}>{showPass ? 'Ẩn' : 'Hiện'}</button>
            </div>
            <input id="pw" className="in" type={showPass ? 'text' : 'password'} value={form.password} onChange={set('password')}
              placeholder="Ít nhất 6 ký tự" autoComplete={isLogin ? 'current-password' : 'new-password'} />
          </div>

          {isLogin && (
            <div className="auth-demo-box">
              <span className="xs muted b">Tài khoản dùng thử (mật khẩu 123456)</span>
              <div className="auth-demo-pills">
                {DEMO_CUSTOMERS.map(c => (
                  <button key={c.email} type="button" className={'auth-demo-pill' + (form.username === c.email ? ' on' : '')}
                    onClick={() => { setForm({ ...form, username: c.email, password: '123456' }); setError(''); }}>
                    <Icon name="user" size={14} />
                    <span><strong title={c.name}>{c.name.split(' ').slice(-2).join(' ')}</strong><small>{c.email}</small></span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <ErrorBox text={error} />

          <button type="submit" className="btn btn-primary btn-lg btn-wide" disabled={loading}>
            {loading ? (isLogin ? 'Đang đăng nhập…' : 'Đang tạo tài khoản…') : (isLogin ? 'Đăng nhập' : 'Tạo tài khoản')}
          </button>

          <div className="auth-or">hoặc</div>
          <Link to="/" className="btn btn-lg btn-wide">Tiếp tục không đăng nhập<Icon name="next" size={16} /></Link>
        </form>
      </section>
    </div>
  );
}
