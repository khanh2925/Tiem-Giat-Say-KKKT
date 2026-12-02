import { useNavigate } from 'react-router-dom';
import { Button, Result } from 'antd';
import { useAuth, homeOf } from '../../context/AuthContext';

// Trang 404: đường dẫn không tồn tại — nút quay về đúng trang chủ theo vai trò (T23)
export default function NotFound() {
  const navigate = useNavigate();
  const { user } = useAuth();
  return (
    <Result status="404" title="Không tìm thấy trang" subTitle="Đường dẫn này không tồn tại."
      extra={<Button type="primary" size="large" onClick={() => navigate(user ? homeOf(user) : '/')}>Về trang chủ</Button>} style={{ paddingTop: 80 }} />
  );
}
