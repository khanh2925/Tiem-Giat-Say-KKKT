import { Button, Card, Result } from 'antd';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { orderCode } from '../../utils/format';

// Trang chung hiển thị sau khi thanh toán mã PayOS của shipper (khách hay shipper mở đều xem được)
export default function KetQuaThanhToan() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const status = params.get('payos');
  const orderId = Number(params.get('orderId')) || null;
  const ok = status === 'success';

  const backAction = user?.roleName === 'SHIPPER'
    ? <Button type="primary" onClick={() => navigate('/shipper')}>Quay lại màn giao hàng</Button>
    : user?.roleName === 'CUSTOMER'
      ? <Button type="primary" onClick={() => navigate('/don-cua-toi')}>Xem đơn của tôi</Button>
      : <Button type="primary" onClick={() => navigate('/')}>Về trang chủ</Button>;

  return (
    <div style={{ minHeight: '70vh', display: 'grid', placeItems: 'center', padding: 16 }}>
      <Card style={{ maxWidth: 460, width: '100%' }}>
        <Result
          status={ok ? 'success' : 'info'}
          title={ok ? 'Đã nhận thanh toán' : 'Chưa xác nhận thanh toán'}
          subTitle={ok
            ? `${orderId ? `Đơn ${orderCode(orderId)} đã được thanh toán. ` : ''}Bạn có thể đóng trang này hoặc đưa máy lại cho shipper xác nhận giao đồ.`
            : 'Giao dịch chưa hoàn tất. Hãy báo shipper kiểm tra lại trên màn giao hàng.'}
          extra={backAction}
        />
      </Card>
    </div>
  );
}
