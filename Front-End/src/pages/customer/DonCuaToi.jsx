import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, App, Button, Card, Descriptions, Flex, Image, Space, Typography } from 'antd';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import OrderTimeline from '../../components/common/OrderTimeline';
import { Tabs, Loading, ErrorBox, SearchBox } from '../../components/common/ui';
import { vnd, orderCode, dateTime, shipText, slotText, qtyText } from '../../utils/format';
import { isPayOSMethod, isVNPayMethod, parseGatewayReturn } from '../../utils/payment';
import { OrderLines, OrderProgress, OrderTitle, PickList } from './KhachChung';

const { Text } = Typography;
// Đơn đã kết thúc (tab "Đã xong"), còn lại là "Đang xử lý"
const DONE = ['COMPLETED', 'CANCELLED'];   // giao thất bại vẫn còn chạy: tiệm hẹn giao lại

export default function DonCuaToi() {
  const { user } = useAuth();
  const { message } = App.useApp();
  const navOrderId = useLocation().state?.orderId ?? null;
  const [searchParams, setSearchParams] = useSearchParams();
  const [orders, setOrders] = useState(null);
  const [reviewedIds, setReviewedIds] = useState([]);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('active');
  const [keyword, setKeyword] = useState('');
  const [selId, setSelId] = useState(navOrderId); // null = điện thoại đang xem danh sách
  const [payment, setPayment] = useState(null);
  const [payMethods, setPayMethods] = useState([]);
  const [paymentBanner, setPaymentBanner] = useState(null);

  // Tải đơn của khách + các đơn đã đánh giá + phương thức thanh toán đang bật (T9), tự cập nhật 20s/lần (T25)
  useEffect(() => {
    const loadOrders = () => api.get(`/api/orders/customer/${user.id}`)
      .then(list => {
        const sorted = list.sort((a, b) => b.id - a.id);
        setOrders(sorted);
        if (navOrderId) {
          const target = sorted.find(o => o.id === navOrderId);
          if (target) setTab(DONE.includes(target.status) ? 'done' : 'active');
        }
      })
      .catch(e => setError(prev => prev || e.message));
    loadOrders();
    api.get(`/api/reviews/customer/${user.id}`)
      .then(list => setReviewedIds(list.map(r => r.orderId)))
      .catch(() => {});
    api.get('/api/payment-methods')
      .then(list => setPayMethods(list.filter(m => m.isActive)))
      .catch(() => {});
    const t = setInterval(() => api.get(`/api/orders/customer/${user.id}`)
      .then(list => setOrders(list.sort((a, b) => b.id - a.id))).catch(() => {}), 20000);
    return () => clearInterval(t);
  }, [user.id]);

  // T19: Xử lý kết quả cổng thanh toán quay về — luôn kiểm tra trạng thái thật từ API, không tin message trên URL
  useEffect(() => {
    const res = parseGatewayReturn(searchParams);
    if (!res || !orders) return;
    setSearchParams({}, { replace: true });
    if (res.orderId) {
      const target = orders.find(o => o.id === res.orderId);
      if (target) {
        setTab(DONE.includes(target.status) ? 'done' : 'active');
        setSelId(res.orderId);
      }
      api.get(`/api/payments/order/${res.orderId}`)
        .then(p => {
          setPayment(p);
          if (p?.status === 'SUCCESS') {
            const text = `Thanh toán ${p.paymentMethodName || res.gateway} thành công cho đơn ${orderCode(res.orderId)}`;
            setPaymentBanner({ type: 'success', text });
            message.success(text);
          } else {
            const text = `Giao dịch ${res.gateway} chưa hoàn tất`;
            setPaymentBanner({ type: 'error', text });
            message.error(text);
          }
        })
        .catch(() => {
          const text = `Giao dịch ${res.gateway} chưa hoàn tất hoặc đã bị huỷ`;
          setPaymentBanner({ type: 'error', text });
          message.error(text);
        });
    } else {
      const text = `Giao dịch ${res.gateway} chưa hoàn tất`;
      setPaymentBanner({ type: 'error', text });
      message.error(text);
    }
  }, [searchParams, orders]);

  // Tra cứu đơn của mình (UC24): gõ mã đơn (97, DH-0097) hoặc tên dịch vụ
  const kw = keyword.trim().toLowerCase();
  const found = (orders || []).filter(o => !kw || [orderCode(o.id), ...o.items.map(i => i.serviceName)].some(t => t.toLowerCase().includes(kw)));
  const activeList = found.filter(o => !DONE.includes(o.status));
  const doneList = found.filter(o => DONE.includes(o.status));
  const list = tab === 'active' ? activeList : doneList;
  const current = list.find(o => o.id === selId) || list[0];

  // Lấy thanh toán của đơn đang xem (chưa có thì backend trả 404 -> null)
  useEffect(() => {
    setPayment(null);
    if (current) api.get(`/api/payments/order/${current.id}`).then(setPayment).catch(() => {});
  }, [current?.id]);

  if (error) return <ErrorBox text={error} />;
  if (!orders) return <Loading />;

  const switchTab = (t) => { setTab(t); setSelId(null); };
  const tabs = [
    { key: 'active', label: 'Đang xử lý', count: activeList.length },
    { key: 'done', label: 'Đã xong', count: doneList.length }
  ];

  return (
    <Flex vertical gap={12} className="kh-fill">
      {paymentBanner && (
        <Alert type={paymentBanner.type} showIcon closable message={paymentBanner.text} onClose={() => setPaymentBanner(null)} />
      )}
      <div className={'kh-split kh-toggle kh-fill' + (selId ? ' has-detail' : '')}>
        <Card className="kh-pane kh-listpane" title={<Tabs items={tabs} value={tab} onChange={switchTab} />} styles={{ body: { padding: 0 } }}>
          <div style={{ padding: '12px 20px 4px' }}>
            <SearchBox value={keyword} onChange={v => { setKeyword(v); setSelId(null); }} placeholder="Mã đơn hoặc dịch vụ" style={{ width: '100%' }} />
          </div>
          <PickList items={list} activeId={current?.id} onPick={setSelId} empty={kw ? 'Không có đơn nào khớp.' : 'Chưa có đơn nào ở mục này.'} render={o => (
            <Flex vertical gap={2}>
              <Flex align="center" justify="space-between" gap={8}><span className="mono">{orderCode(o.id)}</span><StatusChip status={o.status} /></Flex>
              <Text strong ellipsis>{o.items.map(i => `${i.serviceName} × ${qtyText(i.quantity, i.unit)}`).join(' · ') || 'Chờ tiệm kiểm đồ'}</Text>
              <Text type="secondary">{vnd(o.totalPrice)}</Text>
            </Flex>
          )} />
        </Card>

        {current && <OrderDetail order={current} payment={payment} payMethods={payMethods}
          canReview={current.status === 'COMPLETED' && !reviewedIds.includes(current.id)}
          onBack={() => setSelId(null)} />}
      </div>
    </Flex>
  );
}

// Chi tiết đơn: tiến trình, món + tiền, ảnh kiểm đồ, giao nhận & thanh toán
function OrderDetail({ order, payment, payMethods, canReview, onBack }) {
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [paying, setPaying] = useState(null); // 'payos' | 'vnpay' | null

  const hasPayOS = payMethods.some(isPayOSMethod);
  const hasVNPay = payMethods.some(isVNPayMethod);
  const canPayOnline = !payment && ['READY_FOR_PICKUP', 'DELIVERING', 'SHIPPED', 'FAILED'].includes(order.status) && Number(order.totalPrice) > 0;
  const payOnline = async (gateway, endpoint) => {
    if (paying) return;
    setPaying(gateway);
    try {
      const res = await api.post(endpoint, { orderId: order.id, returnPath: '/don-cua-toi' });
      window.location.href = res.paymentUrl;
    } catch (e) {
      message.error(e.message);
      setPaying(null);
    }
  };
  // Thông tin giao nhận & thanh toán (dòng nào không có dữ liệu thì bỏ)
  const info = [
    { label: 'Hình thức', children: shipText(order) },
    (order.pickupDate || order.returnDate) && { label: 'Lịch hẹn', children: [
      order.pickupDate && `${order.isPickup ? 'Lấy' : 'Mang tới'} ${slotText(order.pickupDate, order.pickupSessionName)}`,
      order.returnDate && `Giao ${slotText(order.returnDate, order.returnSessionName)}`].filter(Boolean).join(' · ') },
    order.receiverStreet && { label: 'Địa chỉ', children: order.receiverStreet + (order.deliveryAreaName ? `, ${order.deliveryAreaName}` : '') },
    { label: 'Nhận đồ / trả đồ', children: `${dateTime(order.receivedDate) || 'Chưa nhận'} · ${dateTime(order.returnedDate) || 'Chưa trả'}` },
    order.status !== 'CANCELLED' && { label: 'Thanh toán', children: payment
      ? <Flex wrap gap={6} align="center">{payment.paymentMethodName}<StatusChip type="payment" status={payment.status} /></Flex>
      : 'Trả khi nhận đồ: tiền mặt, hoặc quét mã PayOS (tại quầy, của shipper, hoặc tự trả ở Đơn của tôi khi đồ đã xong).' },
    order.note && { label: 'Ghi chú', children: <span style={{ whiteSpace: 'pre-line' }}>{order.note}</span> }
  ].filter(Boolean).map((x, i) => ({ key: i, ...x }));

  return (
    <Card className="kh-pane kh-detail" title={<OrderTitle order={order} onBack={onBack} />}
      extra={<Space>
        {canPayOnline && hasPayOS && (
          <Button size="small" type="primary" loading={paying === 'payos'} disabled={!!paying} icon={<Icon name="card" size={15} />} onClick={() => payOnline('payos', '/api/payment/payos/create')}>
            Thanh toán PayOS
          </Button>
        )}
        {canPayOnline && hasVNPay && (
          <Button size="small" loading={paying === 'vnpay'} disabled={!!paying} icon={<Icon name="card" size={15} />} onClick={() => payOnline('vnpay', '/api/payment/create')}>
            Thanh toán VNPay
          </Button>
        )}
        <Button size="small" icon={<Icon name="help" size={15} />} onClick={() => navigate('/ho-tro', { state: { orderId: order.id } })}>Cần hỗ trợ</Button>
        {canReview && <Button size="small" type="primary" icon={<Icon name="star" size={15} />} onClick={() => navigate('/danh-gia', { state: { orderId: order.id } })}>Đánh giá</Button>}
      </Space>}
      styles={{ body: { display: 'flex', flexDirection: 'column', gap: 16 } }}>
      <OrderProgress order={order} />
      <div className="kh-2col">
        <Flex vertical gap={16}>
          <Card size="small" title="Đồ đã gửi"><OrderLines order={order} paid={payment?.status === 'SUCCESS'} /></Card>
          {/* Ảnh nhân viên chụp khi kiểm đồ: bấm để phóng to */}
          {order.images.length > 0 && (
            <Card size="small" title="Ảnh tiệm chụp khi nhận đồ">
              <Image.PreviewGroup>
                <Flex wrap gap={10}>
                  {order.images.map(img => (
                    <Flex key={img.id} vertical gap={4} style={{ width: 104 }}>
                      <Image src={img.imgUrl} alt={img.note || 'Ảnh kiểm đồ'} width={104} height={104} style={{ objectFit: 'cover', borderRadius: 8 }} />
                      {img.note && <Text type="secondary" style={{ fontSize: 12 }}>{img.note}</Text>}
                    </Flex>
                  ))}
                </Flex>
              </Image.PreviewGroup>
            </Card>
          )}
        </Flex>
        <Flex vertical gap={16}>
          <Card size="small" title="Giao nhận & thanh toán">
            <Descriptions column={1} size="small" items={info} />
          </Card>
          {/* Lịch sử đơn (nhật ký đọc từ MongoDB): khách chỉ thấy vai trò người làm, không thấy tên nhân viên */}
          <Card size="small" title="Lịch sử đơn" styles={{ body: { maxHeight: 220, overflowY: 'auto', paddingBlock: 4 } }}>
            <OrderTimeline orderId={order.id} reloadKey={order} showName={false} />
          </Card>
        </Flex>
      </div>
    </Card>
  );
}
