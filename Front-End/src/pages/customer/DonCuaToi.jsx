import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { PAYMENT_STATUS } from '../../constants/status';
import { vnd, orderCode, dateTime } from '../../utils/format';
import './KhachTrang.css';

// Đơn đã kết thúc (tab "Đã xong"), còn lại là "Đang xử lý"
const DONE = ['COMPLETED', 'CANCELLED', 'FAILED'];
const STEPS = ['Đã đặt lịch', 'Đã nhận đồ', 'Đang giặt', 'Sẵn sàng giao', 'Hoàn tất'];
// Trạng thái -> bước hiện tại trên thanh tiến trình (5 = xong hết)
const STEP_OF = { PENDING: 0, PENDING_PAYMENT: 1, PROCESSING: 2, READY_FOR_PICKUP: 3, DELIVERING: 3, SHIPPED: 4, COMPLETED: 5 };
// Câu thông báo lớn theo trạng thái
const HEADLINE = {
  PENDING: ['Tiệm đã nhận lịch của bạn', 'Shipper sẽ tới lấy đồ theo lịch hẹn và gọi trước khi tới.'],
  PENDING_PAYMENT: ['Tiệm đã nhận đồ, chờ thanh toán', 'Tiệm đã cân, đếm và chụp ảnh đồ. Thanh toán xong tiệm bắt đầu giặt.'],
  PROCESSING: ['Đồ của bạn đang được giặt', 'Tiệm sẽ báo khi đồ sẵn sàng giao lại.'],
  READY_FOR_PICKUP: ['Đồ đã giặt xong', 'Tiệm sẽ giao lại cho bạn hoặc bạn ghé quầy nhận.'],
  DELIVERING: ['Shipper đang giao đồ cho bạn', 'Shipper sẽ gọi trước khi tới.'],
  SHIPPED: ['Đã giao đồ', 'Cảm ơn bạn đã dùng dịch vụ!'],
  COMPLETED: ['Đơn đã hoàn thành', 'Cảm ơn bạn đã dùng dịch vụ!'],
  FAILED: ['Giao không thành công', 'Tiệm sẽ liên hệ để hẹn lại. Bạn có thể gửi yêu cầu hỗ trợ.'],
  CANCELLED: ['Đơn đã hủy', 'Đơn này không còn được xử lý.']
};
const UNIT = { KG: 'kg', ITEM: 'cái' };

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

  if (error) return <p className="err">{error}</p>;
  if (!orders) return <p className="empty">Đang tải đơn của bạn…</p>;

  const switchTab = (t) => { setTab(t); setSelId(null); };

  return (
    <div className={'kh-split' + (selId ? ' has-detail' : '')}>
      <aside className="card kh-list">
        <div className="kh-list-head">
          <h1>Đơn của tôi</h1>
          <div className="kh-seg" role="tablist">
            <button className={tab === 'active' ? 'on' : ''} onClick={() => switchTab('active')}>Đang xử lý · {activeList.length}</button>
            <button className={tab === 'done' ? 'on' : ''} onClick={() => switchTab('done')}>Đã xong · {doneList.length}</button>
          </div>
        </div>
        {list.length === 0 && <p className="empty">Chưa có đơn nào ở mục này.</p>}
        {list.map(o => (
          <button key={o.id} className={'kh-item' + (current && o.id === current.id ? ' on' : '')} onClick={() => setSelId(o.id)}>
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
  );
}

function OrderDetail({ order, payment, canReview, onBack }) {
  const step = STEP_OF[order.status];
  const [headline, sub] = HEADLINE[order.status] || [order.status, ''];
  const paid = payment?.status === 'SUCCESS';
  // Mốc thời gian có trong dữ liệu: ngày nhận đồ, ngày trả đồ
  const stepTime = ['', dateTime(order.receivedDate), '', '', dateTime(order.returnedDate)];

  return (
    <section className="kh-detail">
      <button className="btn btn-sm kh-back" onClick={onBack}><Icon name="back" size={16} />Danh sách đơn</button>

      <div className="card card-pad col" style={{ gap: 16 }}>
        <div className="row" style={{ flexWrap: 'wrap', gap: 12 }}>
          <span className="mono" style={{ fontSize: 18 }}>{orderCode(order.id)}</span>
          <StatusChip status={order.status} />
          <span className="spacer" />
          <Link to="/ho-tro" className="btn btn-sm"><Icon name="help" size={16} />Cần hỗ trợ</Link>
          {canReview && <Link to="/danh-gia" className="btn btn-sm btn-primary"><Icon name="star" size={16} />Đánh giá</Link>}
        </div>
        <div>
          <h2>{headline}</h2>
          <span className="small ink2">{sub}</span>
        </div>
        {step !== undefined && (
          <ol className="kh-steps" aria-label="Tiến trình">
            {STEPS.map((label, i) => (
              <li key={label} className={i < step ? 'done' : i === step ? 'now' : ''}>
                <span className="track"><span className="dot" /><span className="bar" /></span>
                <span>{label}</span>
                <span className="xs muted">{stepTime[i]}</span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="kh-2col">
        <div className="col" style={{ gap: 16 }}>
          {/* Món đã gửi + tiền */}
          <div className="card">
            <div className="kh-head"><h3>Đồ đã gửi</h3></div>
            {order.items.length === 0 && <p className="empty small">Tiệm sẽ cân, đếm và ghi món khi nhận đồ.</p>}
            {order.items.map(i => (
              <div key={i.detailId} className="kh-line">
                <span style={{ flex: 1 }}>
                  {i.serviceName}
                  {i.itemCondition && <span className="xs muted" style={{ display: 'block' }}>Kiểm đồ: {i.itemCondition}</span>}
                </span>
                <span className="ink2">× {i.quantity} {UNIT[i.unit] || i.unit}</span>
                <strong style={{ width: 100, textAlign: 'right' }}>{vnd(i.subtotal)}</strong>
              </div>
            ))}
            <div className="kh-sum"><span>Phí giao nhận</span><span>{vnd(order.shippingFee)}</span></div>
            <div className="kh-total"><strong className="small">{paid ? 'Đã thanh toán' : 'Tổng tiền'}</strong><strong>{vnd(order.totalPrice)}</strong></div>
          </div>

          {/* Ảnh nhân viên chụp khi kiểm đồ */}
          {order.images.length > 0 && (
            <div className="card card-pad col">
              <h3>Ảnh tiệm chụp khi nhận đồ</h3>
              <span className="xs muted">Nhân viên ghi lại tình trạng đồ trước khi giặt để bạn đối chiếu.</span>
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
        <div className="card card-pad col" style={{ gap: 12 }}>
          <h3>Giao nhận & thanh toán</h3>
          <div className="kh-info"><Icon name="truck" /><span><span className="xs">Hình thức</span>{order.isPickup ? 'Tiệm tới lấy đồ tận nhà' : 'Gửi đồ tại quầy'}</span></div>
          {order.receiverStreet && (
            <div className="kh-info"><Icon name="map" /><span><span className="xs">Địa chỉ</span>{order.receiverStreet}{order.deliveryAreaName && `, ${order.deliveryAreaName}`}</span></div>
          )}
          <div className="kh-info"><Icon name="clock" /><span><span className="xs">Nhận đồ / trả đồ</span>{dateTime(order.receivedDate) || 'Chưa nhận'} · {dateTime(order.returnedDate) || 'Chưa trả'}</span></div>
          <div className="kh-info"><Icon name="card" /><span><span className="xs">Thanh toán</span>
            {payment
              ? <>{payment.paymentMethodName} · <span className={'chip ' + (PAYMENT_STATUS[payment.status]?.cls || 'chip-gray')}>{PAYMENT_STATUS[payment.status]?.label || payment.status}</span></>
              : 'Chưa thanh toán. Trả một lần khi nhận lại đồ.'}
          </span></div>
          {order.note && <p className="kh-note">{order.note}</p>}
        </div>
      </div>
    </section>
  );
}
