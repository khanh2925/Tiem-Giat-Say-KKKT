import { useNavigate } from 'react-router-dom';
import { Button, Result } from 'antd';

// Trang 404: đường dẫn không tồn tại
export default function NotFound() {
  const navigate = useNavigate();
  return (
    <Result status="404" title="Không tìm thấy trang" subTitle="Đường dẫn này không tồn tại."
      extra={<Button type="primary" size="large" onClick={() => navigate('/')}>Về trang chủ</Button>} style={{ paddingTop: 80 }} />
  );
}
