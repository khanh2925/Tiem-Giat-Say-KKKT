import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="empty" style={{ paddingTop: 120 }}>
      <h1>Không tìm thấy trang</h1>
      <p style={{ margin: '8px 0 16px' }}>Đường dẫn này không tồn tại.</p>
      <Link to="/" className="btn btn-primary">Về trang chủ</Link>
    </div>
  );
}
