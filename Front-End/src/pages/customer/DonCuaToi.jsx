import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { Tabs, Loading, Empty, ErrorBox } from '../../components/common/ui';
import { PAYMENT_STATUS } from '../../constants/status';
import { vnd, orderCode, dateTime, shipText, slotText } from '../../utils/format';
import { BackButton, OrderSummary, OrderItems } from './KhachChung';

// Đơn đã kết thúc (tab "Đã xong"), còn lại là "Đang xử lý"
const DONE = ['COMPLETED', 'CANCELLED'];   // giao thất bại vẫn còn chạy: tiệm hẹn giao lại

export default function DonCuaToi() {
  const { user } = useAuth();
  const [orders, setOrders] = useState(null);
  const [reviewedIds, setReviewedIds] = useState([]);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('active');
  const [selId, setSelId] = useState(null); // null = điện thoại đang xem danh sách
  const [payment, setPayment] = useState(null);

  // Tải đơn của khách + các đơn đã đánh giá
  useEffect(() => {
    api.get(`/api/orders/customer/${user.id}`)
      .then(list => setOrders(list.sort((a, b) => b.id - a.id)))
      .catch(e => setError(e.message));
    api.get(`/api/reviews/customer/${user.id}`)
      .then(list => setReviewedIds(list.map(r => r.orderId)))
      .catch(() => {});
  }, [user.id]);

  const activeList = (orders || []).filter(o => !DONE.includes(o.status));
  const doneList = (orders || []).filter(o => DONE.includes(o.status));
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
    <div className="kh-page">
      <div className={'kh-split' + (selId ? ' has-detail' : '')}>
        <aside className="card kh-list">
          <div className="kh-list-head"><Tabs items={tabs} value={tab} onChange={switchTab} /></div>
          {list.length === 0 && <Empty text="Chưa có đơn nào ở mục này." />}
          {list.map(o => (
            <button key={o.id} className={'kh-item' + (o.id === current?.id ? ' on' : '')} onClick={() => setSelId(o.id)}>
              <span className="row"><span className="code">{orderCode(o.id)}</span><span className="spacer" /><StatusChip status={o.status} /></span>
              <strong>{o.items.map(i => `${i.serviceName} ×${i.quantity}`).join(' · ') || 'Chờ tiệm kiểm đồ'}</strong>
              <span className="small muted">{vnd(o.totalPrice)}</span>
            </button>
          ))}
        </aside>

        {current && <OrderDetail order={current} payment={payment}
          canReview={current.status === 'COMPLETED' && !reviewedIds.includes(current.id)}
          onBack={() => setSelId(null)} />}
      </div>
    </div>
  );
}

// Chi tiết đơn: tiến trình, món + tiền, ảnh kiểm đồ, giao nhận & thanh toán
function OrderDetail({ order, payment, canReview, onBack }) {
  const pay = payment && (PAYMENT_STATUS[payment.status] || { label: payment.status, cls: 'chip-gray' });

  return (
    <section className="kh-detail">
      <BackButton label="Danh sách đơn" onClick={onBack} />
      <OrderSummary order={order}>
        <Link to="/ho-tro" className="btn btn-sm"><Icon name="help" size={16} />Cần hỗ trợ</Link>
        {canReview && <Link to="/danh-gia" className="btn btn-sm btn-primary"><Icon name="star" size={16} />Đánh giá</Link>}
      </OrderSummary>

      <div className="kh-2col">
        <div className="kh-stack">
          <OrderItems order={order} paid={payment?.status === 'SUCCESS'} />

          {/* Ảnh nhân viên chụp khi kiểm đồ */}
          {order.images.length > 0 && (
            <div className="card kh-card">
              <h2 className="section-title">Ảnh tiệm chụp khi nhận đồ</h2>
              <div className="kh-photos">
                {order.images.map(img => (
                  <figure key={img.id}>
                    <img src={img.imgUrl} alt={img.note || 'Ảnh kiểm đồ'} />
                    <figcaption>{img.note}</figcaption>
                  </figure>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Giao nhận & thanh toán */}
        <div className="card kh-card">
          <h2 className="section-title">Giao nhận &amp; thanh toán</h2>
          <div className="kh-info"><Icon name="truck" /><span><span className="xs">Hình thức</span>{shipText(order)}</span></div>
          {(order.pickupDate || order.returnDate) && (
            <div className="kh-info"><Icon name="clock" /><span><span className="xs">Lịch hẹn</span>
              {[order.pickupDate && `${order.isPickup ? 'Lấy' : 'Mang tới'} ${slotText(order.pickupDate, order.pickupSessionName)}`,
                order.returnDate && `Giao ${slotText(order.returnDate, order.returnSessionName)}`].filter(Boolean).join(' · ')}
            </span></div>
          )}
          {order.receiverStreet && (
            <div className="kh-info"><Icon name="map" /><span><span className="xs">Địa chỉ</span>{order.receiverStreet}{order.deliveryAreaName && `, ${order.deliveryAreaName}`}</span></div>
          )}
          <div className="kh-info"><Icon name="clock" /><span><span className="xs">Nhận đồ / trả đồ</span>{dateTime(order.receivedDate) || 'Chưa nhận'} · {dateTime(order.returnedDate) || 'Chưa trả'}</span></div>
          <div className="kh-info"><Icon name="card" /><span><span className="xs">Thanh toán</span>
            {pay ? <>{payment.paymentMethodName} · <span className={'chip ' + pay.cls}>{pay.label}</span></> : 'Chưa thanh toán. Trả một lần khi nhận lại đồ.'}
          </span></div>
          {order.note && <p className="kh-note">{order.note}</p>}
        </div>
      </div>
    </section>
  );
}
