import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button, Form, Input } from 'antd';
import { ErrorBox } from '../../components/common/ui';
import { useAuth, homeOf } from '../../context/AuthContext';
import { AuthShell, DemoPicker, DEMO_ACCOUNTS, pill } from './KhachDangNhap';

// Đăng nhập cho nhân viên quầy, quản lý, shipper
export default function DangNhap() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;
  const [form] = Form.useForm();
  const username = Form.useWatch('username', form);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem('kkkt_expired')) {
        sessionStorage.removeItem('kkkt_expired');
        setError('Phiên đăng nhập đã hết, vui lòng đăng nhập lại.');
      }
    } catch { /* bỏ qua */ }
  }, []);

  const submit = async ({ username, password }) => {
    setLoading(true);
    try {
      const user = await login(username.trim(), password);
      // Khách hàng lỡ vào trang này thì đưa về trang chủ khách
      navigate(user.roleName === 'CUSTOMER' ? '/' : (from || homeOf(user)), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Đăng nhập">
      <Form form={form} size="large" requiredMark={false} onFinish={submit} onValuesChange={() => setError('')}>
        <Form.Item name="username" rules={[{ required: true, whitespace: true, message: 'Nhập số điện thoại hoặc email.' }]}>
          <Input {...pill('Số điện thoại hoặc email', 'user')} autoComplete="username" />
        </Form.Item>
        <Form.Item name="password" rules={[{ required: true, message: 'Nhập mật khẩu.' }]}>
          <Input.Password {...pill('Mật khẩu')} autoComplete="current-password" />
        </Form.Item>
        <DemoPicker items={DEMO_ACCOUNTS} current={username} onPick={(email) => { form.setFieldsValue({ username: email, password: '123456' }); setError(''); }} />
        <ErrorBox text={error} />
        <Button htmlType="submit" block loading={loading} className="btn-glass">{loading ? 'Đang đăng nhập…' : 'Đăng nhập'}</Button>
      </Form>
      <p className="link">Bạn là khách hàng? <Link to="/khach/dang-nhap">Đặt lịch giặt</Link></p>
    </AuthShell>
  );
}
