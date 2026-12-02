import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button, Form, Input } from 'antd';
import Icon from '../../components/common/Icon';
import { ErrorBox } from '../../components/common/ui';
import { api } from '../../services/api';
import { useAuth, homeOf } from '../../context/AuthContext';
import SkyScene from '../../components/common/SkyScene';
import './DangNhap.css';

// Tài khoản dùng thử (mật khẩu 123456), dùng chung cho 2 trang đăng nhập: bấm 1 chạm để điền sẵn.
// Đăng nhập xong tự vào đúng trang theo vai trò (homeOf), nên trang nào cũng đăng nhập được mọi vai.
export const DEMO_ACCOUNTS = [
  { title: 'Quản lý', email: 'admin@kkkt.vn', icon: 'shield' },
  { title: 'Nhân viên quầy', email: 'quay@kkkt.vn', icon: 'store' },
  { title: 'Shipper', email: 'ship@kkkt.vn', icon: 'truck' },
  { title: 'Khách hàng', email: 'an@gmail.com', icon: 'user' }
];

// Khung chung 2 trang đăng nhập: cảnh dây phơi + dãy nhà làm nền, khung kính mờ ở giữa
export function AuthShell({ title, children }) {
  return (
    <div className="auth">
      <SkyScene />
      <main className="glass">
        <h1>{title}</h1>
        {children}
      </main>
    </div>
  );
}

// Ô nhập dạng viên thuốc: chỉ có chữ gợi ý + icon bên phải (nhãn ẩn cho trình đọc màn hình qua aria-label)
export const pill = (placeholder, icon) => ({ placeholder, 'aria-label': placeholder, suffix: icon && <Icon name={icon} size={18} /> });

// Nút điền nhanh tài khoản dùng thử: items = [{ title, email, icon }]. Điện thoại ẩn email, chỉ còn tên
export function DemoPicker({ items, current, onPick }) {
  return (
    <div className="auth-demo">
      <span className="auth-demo-head">Tài khoản dùng thử · mật khẩu 123456</span>
      <div className="auth-demo-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
        {items.map((a) => (
          <Button key={a.email} className={current === a.email ? 'on' : ''} icon={<Icon name={a.icon} size={14} />} onClick={() => onPick(a.email)}>
            <span className="auth-demo-txt"><strong>{a.title}</strong><small>{a.email}</small></span>
          </Button>
        ))}
      </div>
    </div>
  );
}

// Kiểm tra ô đăng ký giống bản cũ (bỏ khoảng trắng trong SĐT)
const phoneRule = { validator: (_, v) => (/^0\d{9}$/.test((v || '').replace(/\s/g, '')) ? Promise.resolve() : Promise.reject(new Error('Số điện thoại phải có 10 số, bắt đầu bằng 0.'))) };
const emailRule = { validator: (_, v) => ((v || '').includes('@') ? Promise.resolve() : Promise.reject(new Error('Email chưa đúng định dạng.'))) };

// Đăng nhập / đăng ký của khách hàng. Máy tính và điện thoại dùng chung trang này (CSS tự đổi bố cục)
export default function KhachDangNhap() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;
  const [form] = Form.useForm();
  const username = Form.useWatch('username', form);
  const [tab, setTab] = useState('login'); // 'login' | 'register'
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const isLogin = tab === 'login';

  useEffect(() => {
    try {
      if (sessionStorage.getItem('kkkt_expired')) {
        sessionStorage.removeItem('kkkt_expired');
        setError('Phiên đăng nhập đã hết, vui lòng đăng nhập lại.');
      }
    } catch { /* bỏ qua */ }
  }, []);

  const submit = async (v) => {
    if (loading) return;
    setLoading(true);
    try {
      if (!isLogin) {
        // Tạo tài khoản rồi đăng nhập luôn bằng email vừa tạo
        await api.post('/api/auth/register', {
          name: v.name.trim(), phoneNumber: v.phoneNumber.replace(/\s/g, ''),
          email: v.email.trim(), password: v.password
        });
        await login(v.email.trim(), v.password);
        navigate(from || '/', { replace: true });
      } else {
        // Lỡ đăng nhập tài khoản nhân viên ở đây thì vẫn đưa về đúng trang làm việc
        const user = await login(v.username.trim(), v.password);
        const dest = user.roleName === 'CUSTOMER' && from ? from : homeOf(user);
        navigate(dest, { replace: true });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title={isLogin ? 'Đăng nhập' : 'Tạo tài khoản'}>
      <Form form={form} size="large" requiredMark={false} onFinish={submit} onValuesChange={() => setError('')}>
        {isLogin ? (
          <Form.Item name="username" rules={[{ required: true, whitespace: true, message: 'Nhập số điện thoại hoặc email.' }]}>
            <Input {...pill('Số điện thoại hoặc email', 'user')} autoComplete="username" />
          </Form.Item>
        ) : (
          <>
            <Form.Item name="name" rules={[{ required: true, whitespace: true, message: 'Chưa nhập họ tên.' }]}>
              <Input {...pill('Họ tên', 'user')} autoComplete="name" />
            </Form.Item>
            <Form.Item name="phoneNumber" rules={[phoneRule]}>
              <Input type="tel" {...pill('Số điện thoại', 'phone')} autoComplete="tel" />
            </Form.Item>
            <Form.Item name="email" rules={[emailRule]}>
              <Input type="email" {...pill('Email', 'mail')} autoComplete="email" />
            </Form.Item>
          </>
        )}
        <Form.Item name="password" rules={[
          { required: true, min: 6, message: 'Mật khẩu cần ít nhất 6 ký tự.' },
          { validator: (_, v) => (isLogin || !v || !/\s/.test(v) ? Promise.resolve() : Promise.reject(new Error('Mật khẩu không được chứa khoảng trắng.'))) }
        ]}>
          <Input.Password {...pill('Mật khẩu (ít nhất 6 ký tự)')} autoComplete={isLogin ? 'current-password' : 'new-password'} />
        </Form.Item>

        {isLogin && <DemoPicker items={DEMO_ACCOUNTS} current={username} onPick={(email) => { form.setFieldsValue({ username: email, password: '123456' }); setError(''); }} />}
        <ErrorBox text={error} />

        <Button htmlType="submit" block loading={loading} className="btn-glass">
          {loading ? (isLogin ? 'Đang đăng nhập…' : 'Đang tạo tài khoản…') : (isLogin ? 'Đăng nhập' : 'Tạo tài khoản')}
        </Button>
      </Form>

      {/* Chuyển qua lại đăng nhập / đăng ký (giống bản thiết kế), hoặc vào xem mà không đăng nhập */}
      <p className="link">
        {isLogin ? 'Chưa có tài khoản? ' : 'Đã có tài khoản? '}
        <button type="button" onClick={() => { setTab(isLogin ? 'register' : 'login'); setError(''); }}>{isLogin ? 'Đăng ký' : 'Đăng nhập'}</button>
      </p>
      <p className="link"><button type="button" onClick={() => navigate('/')}>Xem dịch vụ, không cần đăng nhập <Icon name="next" size={14} /></button></p>
    </AuthShell>
  );
}
