import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Button, Card, Descriptions, Form, Input } from 'antd';
import Icon from '../../components/common/Icon';
import { Empty } from '../../components/common/ui';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { OrderLines, OrderProgress, OrderTitle } from './KhachChung';
import { shipText } from '../../utils/format';

const digits = (s) => String(s || '').replace(/\D/g, '');

// Màn Tra cứu đơn: không cần đăng nhập, nhập mã đơn + số điện thoại đặt đơn
export default function TraCuuDon() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [notFound, setNotFound] = useState('');   // mã vừa tra mà không thấy
  const [loading, setLoading] = useState(false);
  const [myOrderIds, setMyOrderIds] = useState([]);
  const [reviewedIds, setReviewedIds] = useState([]);

  useEffect(() => {
    if (user?.roleName !== 'CUSTOMER') { setMyOrderIds([]); setReviewedIds([]); return; }
    Promise.all([
      api.get(`/api/orders/customer/${user.id}`),
      api.get(`/api/reviews/customer/${user.id}`)
    ]).then(([os, rs]) => {
      setMyOrderIds(os.map(o => o.id));
      setReviewedIds(rs.map(r => r.orderId));
    }).catch(() => {});
  }, [user?.id, user?.roleName]);

  // GET /api/orders/lookup: server so mã đơn + SĐT (khách hoặc người nhận), sai thì báo không tìm thấy
  async function search({ code, phone }) {
    const id = Number(digits(code));
    setOrder(null); setNotFound('');
    if (!id) return setNotFound(code.trim());
    setLoading(true);
    try {
      setOrder(await api.get(`/api/orders/lookup?code=${id}&phone=${encodeURIComponent(digits(phone))}`));
    } catch {
      setNotFound(code.trim());
    }
    setLoading(false);
  }

  const done = order?.status === 'COMPLETED';
  const cancelled = order?.status === 'CANCELLED';
  const canReview = done && user?.roleName === 'CUSTOMER' && myOrderIds.includes(order.id) && !reviewedIds.includes(order.id);
  const info = order && [
    { key: 'ship', label: 'Hình thức', children: shipText(order) + (order.deliveryAreaName && (order.isPickup || order.isDelivery) ? ' · ' + order.deliveryAreaName : '') },
    order.note && { key: 'note', label: 'Ghi chú', children: <span style={{ whiteSpace: 'pre-line' }}>{order.note}</span> },
    !done && !cancelled && { key: 'pay', label: 'Thanh toán', children: 'Trả khi nhận đồ: tiền mặt, hoặc quét mã PayOS (tại quầy, của shipper, hoặc tự trả ở Đơn của tôi khi đồ đã xong).' }
  ].filter(Boolean);

  return (
    <div className="kh-split kh-fill">
      {/* Trái: ô nhập mã đơn + SĐT; phải: đơn tìm được */}
      <Card className="kh-pane" title="Tra cứu đơn">
        <Form layout="vertical" requiredMark={false} onFinish={search} initialValues={{ phone: user?.phoneNumber || '' }}>
          <Form.Item name="code" label="Mã đơn" tooltip="Mã in trên phiếu nhận đồ" rules={[{ required: true, whitespace: true, message: 'Nhập mã đơn' }]}>
            <Input className="mono" placeholder="VD: DH-0004" />
          </Form.Item>
          <Form.Item name="phone" label="Số điện thoại" tooltip="Số điện thoại lúc đặt đơn" rules={[{ required: true, whitespace: true, message: 'Nhập số điện thoại' }]}>
            <Input type="tel" inputMode="numeric" placeholder="VD: 0901 000 001" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={loading} icon={<Icon name="search" size={18} />}>Tra cứu</Button>
        </Form>
      </Card>

      {order ? (
        <Card className="kh-pane" title={<OrderTitle order={order} />}
          extra={canReview && <Button size="small" type="primary" icon={<Icon name="star" size={15} />} onClick={() => navigate('/danh-gia', { state: { orderId: order.id } })}>Đánh giá đơn này</Button>}
          styles={{ body: { display: 'flex', flexDirection: 'column', gap: 16 } }}>
          <OrderProgress order={order} />
          <div className="kh-2col">
            <Card size="small" title="Đồ đã gửi"><OrderLines order={order} /></Card>
            <Card size="small" title="Giao nhận & thanh toán"><Descriptions column={1} size="small" items={info} /></Card>
          </div>
        </Card>
      ) : (
        <Card className="kh-pane" title="Kết quả">
          {notFound
            ? <Alert type="warning" showIcon message={`Không tìm thấy đơn “${notFound}” với số điện thoại này`}
                description="Kiểm tra lại mã trên phiếu nhận đồ, hoặc gọi hotline 0909 686 868 nếu đơn gửi bằng số khác." />
            : <Empty text="Nhập mã đơn và số điện thoại lúc đặt để xem tiến độ đơn." />}
        </Card>
      )}
    </div>
  );
}
