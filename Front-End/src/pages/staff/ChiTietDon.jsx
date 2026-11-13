import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { api } from '../../services/api';
import { ORDER_STATUS, ORDER_STATUS_KEYS } from '../../constants/status';
import { vnd, orderCode, dateTime, initials } from '../../utils/format';
import './ChiTietDon.css';

const UNIT = { KG: 'kg', ITEM: 'món' };
// 5 bước tiến trình, mỗi bước gồm các trạng thái thuộc về nó
const STEPS = [
  { label: 'Tiếp nhận, kiểm đồ', statuses: ['PENDING', 'PENDING_PAYMENT'] },
  { label: 'Đang giặt sấy', statuses: ['PROCESSING'] },
  { label: 'Xong, chờ nhận', statuses: ['READY_FOR_PICKUP'] },
  { label: 'Giao hàng', statuses: ['DELIVERING', 'SHIPPED', 'FAILED'] },
  { label: 'Hoàn tất', statuses: ['COMPLETED'] }
];

export default function ChiTietDon() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [payment, setPayment] = useState(null);
  const [services, setServices] = useState([]);
  const [methods, setMethods] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [toast, setToast] = useState(null);

  const [newItem, setNewItem] = useState(null);   // form thêm dịch vụ: { serviceId, quantity, itemCondition }
  const [photo, setPhoto] = useState({ imgUrl: '', note: '' });
  const [pay, setPay] = useState({ methodId: null, transactionId: '' });

  // Tải đơn + thanh toán (chưa thanh toán thì backend trả 404 → coi như null)
  const load = () => {
    api.get(`/api/orders/${id}`).then(setOrder).catch(e => setLoadError(e.message));
    api.get(`/api/payments/order/${id}`).then(setPayment).catch(() => setPayment(null));
  };
  useEffect(() => {
    load();
    api.get('/api/services').then(setServices).catch(() => {});
    api.get('/api/payment-methods').then(list => setMethods(list.filter(m => m.isActive))).catch(() => {});
  }, [id]);

  const showToast = (text, bad = false) => {
    setToast({ text, bad });
    setTimeout(() => setToast(null), 3000);
  };

  // Gọi 1 API thay đổi đơn, xong thì tải lại; lỗi nghiệp vụ hiện ở toast
  const run = async (call, okText) => {
    try {
      await call();
      load();
      if (okText) showToast(okText);
      return true;
    } catch (e) {
      showToast(e.message, true);
      return false;
    }
  };

  if (loadError) return <div className="page"><p className="empty err">{loadError}</p></div>;
  if (!order) return <div className="page"><p className="empty">Đang tải đơn…</p></div>;

  const editable = ['PENDING', 'PENDING_PAYMENT'].includes(order.status) && !payment;
  const stepIndex = STEPS.findIndex(s => s.statuses.includes(order.status));
  const itemsTotal = order.items.reduce((sum, i) => sum + i.subtotal, 0);
  const logLines = (order.note || '').split('\n').filter(Boolean);

  // ----- Món trong đơn -----
  const changeQty = (item, delta) => {
    const quantity = item.quantity + delta;
    if (quantity <= 0) return;
    run(() => api.put(`/api/orders/${id}/details/${item.detailId}`, { quantity, itemCondition: item.itemCondition }));
  };
  const saveCondition = (item, text) => {
    if (text === (item.itemCondition || '')) return;
    run(() => api.put(`/api/orders/${id}/details/${item.detailId}`, { quantity: item.quantity, itemCondition: text }), 'Đã lưu tình trạng');
  };
  const removeItem = (item) => {
    if (!window.confirm(`Bỏ "${item.serviceName}" khỏi đơn? (đã gọi xác nhận với khách)`)) return;
    run(() => api.del(`/api/orders/${id}/details/${item.detailId}`), 'Đã bỏ dịch vụ');
  };
  const addItem = async () => {
    if (!newItem.serviceId) return showToast('Chọn dịch vụ cần thêm', true);
    const ok = await run(() => api.post(`/api/orders/${id}/details`, { ...newItem, quantity: Number(newItem.quantity) }), 'Đã thêm dịch vụ');
    if (ok) setNewItem(null);
  };

  // ----- Ảnh tiếp nhận -----
  const addPhoto = async () => {
    if (!photo.imgUrl.trim()) return showToast('Dán đường dẫn ảnh', true);
    const ok = await run(() => api.post(`/api/orders/${id}/images`, photo), 'Đã thêm ảnh');
    if (ok) setPhoto({ imgUrl: '', note: '' });
  };

  // ----- Thanh toán -----
  const chosenMethod = methods.find(m => m.id === pay.methodId);
  const confirmPay = () => {
    if (!pay.methodId) return showToast('Chọn phương thức thanh toán', true);
    run(() => api.post('/api/payments', { orderId: order.id, paymentMethodId: pay.methodId, transactionId: pay.transactionId || null }), 'Đã thu tiền');
  };

  return (
    <>
      <header className="ct-top">
        <Link to="/quan-ly/don-hang" className="back-btn" aria-label="Về danh sách đơn"><Icon name="back" size={16} /></Link>
        <h1>Đơn <span className="mono">{orderCode(order.id)}</span></h1>
        <StatusChip status={order.status} />
        {payment && <span className="chip chip-ok">Đã thu tiền</span>}
        <span className="meta">{order.isPickup ? 'Giao tận nơi' : 'Gửi tại quầy'}</span>
        {order.receivedDate && <span className="meta">Nhận · {dateTime(order.receivedDate)}</span>}
        {order.returnedDate && <span className="meta">Trả · {dateTime(order.returnedDate)}</span>}
        <label className="row small" style={{ marginLeft: 'auto' }}>
          <span className="muted">Đổi trạng thái</span>
          <select className="in" style={{ width: 'auto', height: 36 }} value={order.status}
            onChange={e => run(() => api.put(`/api/orders/${id}/status?status=${e.target.value}`), 'Đã đổi trạng thái')}>
            {ORDER_STATUS_KEYS.map(k => <option key={k} value={k}>{ORDER_STATUS[k].label}</option>)}
          </select>
        </label>
      </header>

      <ol className="steps" aria-label="Tiến trình">
        {STEPS.map((s, i) => (
          <li key={s.label} className={(i <= stepIndex ? 'done' : '') + (i === stepIndex ? ' now' : '')}>{s.label}</li>
        ))}
      </ol>

      <div className="ct">
        <div className="col" style={{ gap: 12 }}>
          {/* Đồ trong đơn */}
          <section className="card">
            <div className="ct-head">
              <div className="row"><h2 style={{ fontSize: 16 }}>Đồ trong đơn</h2>
                <span className="xs muted">{editable ? 'Sửa số lượng sau khi cân/đếm. Thêm, bỏ dịch vụ chỉ khi đã gọi khách.' : 'Đơn đã qua bước tiếp nhận hoặc đã thanh toán, không sửa được.'}</span>
              </div>
              {editable && !newItem && (
                <button type="button" className="btn btn-sm" style={{ borderColor: 'var(--accent)', color: 'var(--accent-deep)' }}
                  onClick={() => setNewItem({ serviceId: '', quantity: 1, itemCondition: '' })}>+ Thêm dịch vụ</button>
              )}
            </div>

            {newItem && (
              <div className="row" style={{ flexWrap: 'wrap', margin: '12px 16px 0', padding: 12, borderRadius: 10, background: 'var(--warn-bg)' }}>
                <strong className="small" style={{ width: '100%', color: 'var(--warn-ink)' }}>Đã gọi xác nhận với khách {order.customerPhone} chưa?</strong>
                <select className="in" style={{ flex: '2 1 200px', height: 36 }} value={newItem.serviceId} onChange={e => setNewItem({ ...newItem, serviceId: e.target.value })}>
                  <option value="">Chọn dịch vụ…</option>
                  {services.map(s => <option key={s.id} value={s.id}>{s.name} · {vnd(s.price)}/{UNIT[s.unit]}</option>)}
                </select>
                <input className="in" type="number" min="0.5" step="0.5" style={{ width: 90, height: 36 }} aria-label="Số lượng"
                  value={newItem.quantity} onChange={e => setNewItem({ ...newItem, quantity: e.target.value })} />
                <input className="in" style={{ flex: '2 1 160px', height: 36 }} placeholder="Tình trạng (nếu có)"
                  value={newItem.itemCondition} onChange={e => setNewItem({ ...newItem, itemCondition: e.target.value })} />
                <button type="button" className="btn btn-primary btn-sm" onClick={addItem}>Khách đồng ý, thêm</button>
                <button type="button" className="btn btn-sm" onClick={() => setNewItem(null)}>Để sau</button>
              </div>
            )}

            {order.items.map(item => (
              <div key={item.detailId} className="ct-item">
                <img src={services.find(s => s.id === item.serviceId)?.imageUrl} alt="" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="b small">{item.serviceName}</div>
                  {editable ? (
                    <input className="cond" defaultValue={item.itemCondition || ''} placeholder="Ghi tình trạng: vết bẩn, rách, sứt chỉ…"
                      aria-label={`Tình trạng ${item.serviceName}`} onBlur={e => saveCondition(item, e.target.value.trim())} />
                  ) : <span className="xs muted">{item.itemCondition || 'Không ghi chú tình trạng'}</span>}
                </div>
                <span className="qty">
                  {editable && <button type="button" aria-label="Giảm" onClick={() => changeQty(item, item.unit === 'KG' ? -0.5 : -1)}>−</button>}
                  <span>{item.quantity} {UNIT[item.unit]}</span>
                  {editable && <button type="button" aria-label="Tăng" onClick={() => changeQty(item, item.unit === 'KG' ? 0.5 : 1)}>+</button>}
                </span>
                <strong className="small" style={{ minWidth: 88, textAlign: 'right' }}>{vnd(item.subtotal)}</strong>
                {editable && <button type="button" className="icon-btn" aria-label={`Bỏ ${item.serviceName}`} onClick={() => removeItem(item)}><Icon name="trash" size={15} /></button>}
              </div>
            ))}
          </section>

          {/* Ảnh tiếp nhận */}
          <section className="card card-pad col">
            <h2 style={{ fontSize: 14 }}>Ảnh tiếp nhận <span className="xs muted" style={{ fontWeight: 400 }}>· {order.images.length} ảnh</span></h2>
            <div className="row" style={{ overflowX: 'auto', alignItems: 'flex-start', gap: 12 }}>
              {order.images.length === 0 && <p className="small muted">Chưa có ảnh nào.</p>}
              {order.images.map(img => (
                <div key={img.id} className="ct-photo">
                  <a href={img.imgUrl} target="_blank" rel="noreferrer"><img src={img.imgUrl} alt={img.note || 'Ảnh tiếp nhận'} /></a>
                  <span className="xs muted" style={{ flex: 1 }}>{img.note || 'Không ghi chú'}</span>
                  <button type="button" className="icon-btn" aria-label="Xóa ảnh"
                    onClick={() => window.confirm('Xóa ảnh này?') && run(() => api.del(`/api/orders/${id}/images/${img.id}`), 'Đã xóa ảnh')}>
                    <Icon name="x" size={14} />
                  </button>
                </div>
              ))}
            </div>
            <div className="row" style={{ flexWrap: 'wrap' }}>
              <Icon name="camera" style={{ color: 'var(--accent)' }} />
              <input className="in" style={{ flex: '2 1 220px', height: 36 }} placeholder="Đường dẫn ảnh (https://…)" aria-label="Đường dẫn ảnh"
                value={photo.imgUrl} onChange={e => setPhoto({ ...photo, imgUrl: e.target.value })} />
              <input className="in" style={{ flex: '2 1 180px', height: 36 }} placeholder="Ghi chú vết bẩn, rách… (nếu có)" aria-label="Ghi chú ảnh"
                value={photo.note} onChange={e => setPhoto({ ...photo, note: e.target.value })} />
              <button type="button" className="btn btn-sm" onClick={addPhoto}>Thêm ảnh</button>
            </div>
          </section>
        </div>

        <aside className="col" style={{ gap: 12 }}>
          {/* Khách */}
          <section className="card card-pad row" style={{ gap: 12 }}>
            <span className="avatar" style={{ width: 40, height: 40 }}>{initials(order.customerName)}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h2 style={{ fontSize: 14, fontWeight: 500 }}>{order.customerName} <span className="muted">· {order.customerPhone}</span></h2>
              <span className="xs muted">
                {order.isPickup ? `${order.receiverName || ''} ${order.receiverPhone || ''} · ${order.receiverStreet || ''}, ${order.deliveryAreaName || ''}` : 'Khách nhận đồ tại quầy'}
                {order.receivingStaffName && ` · NV nhận: ${order.receivingStaffName}`}
              </span>
            </div>
            <a href={`tel:${order.customerPhone}`} className="btn btn-sm">Gọi</a>
          </section>

          {/* Tiền + thanh toán */}
          <section className="card card-pad col">
            <h2 style={{ fontSize: 16 }}>Tiền</h2>
            <div className="money"><span className="ink2">Dịch vụ</span><span>{vnd(itemsTotal)}</span></div>
            <div className="money"><span className="ink2">Phí giao nhận</span><span>{vnd(order.shippingFee)}</span></div>
            <div className="money" style={{ alignItems: 'baseline', borderTop: '1px solid var(--rule)', paddingTop: 8 }}>
              <span className="b">Tổng</span><strong style={{ fontSize: 24, color: 'var(--accent-deep)' }}>{vnd(order.totalPrice)}</strong>
            </div>

            {payment ? (
              <div className="small" style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--ok-bg)', color: 'var(--ok-ink)' }}>
                Đã thu {vnd(payment.amount)} · {payment.paymentMethodName} · {dateTime(payment.paymentDate)}
                {payment.transactionId && <> · Mã GD <span className="mono">{payment.transactionId}</span></>}
              </div>
            ) : order.status !== 'CANCELLED' && (
              <div className="pay-box">
                <strong className="small">Thu tiền</strong>
                <div className="methods" role="radiogroup" aria-label="Phương thức thanh toán">
                  {methods.map(m => (
                    <button key={m.id} type="button" role="radio" aria-checked={pay.methodId === m.id} className={pay.methodId === m.id ? 'on' : ''}
                      onClick={() => setPay({ ...pay, methodId: m.id })}>{m.name}</button>
                  ))}
                </div>
                {chosenMethod && chosenMethod.name !== 'Tiền mặt' && (
                  <input className="in" style={{ height: 36 }} placeholder="Mã giao dịch (nếu có)" aria-label="Mã giao dịch"
                    value={pay.transactionId} onChange={e => setPay({ ...pay, transactionId: e.target.value })} />
                )}
                <button type="button" className="btn btn-primary" onClick={confirmPay}>Xác nhận đã thu {vnd(order.totalPrice)}</button>
              </div>
            )}
          </section>

          {/* Nhật ký: backend ghi các thay đổi vào ghi chú đơn, mỗi dòng 1 việc */}
          <section className="card card-pad col">
            <h2 style={{ fontSize: 16 }}>Ghi chú & nhật ký</h2>
            {logLines.length === 0 ? <p className="small muted">Chưa có ghi chú.</p> : (
              <ul className="col small" style={{ listStyle: 'none', margin: 0, padding: 0, maxHeight: 220, overflowY: 'auto' }}>
                {logLines.map((line, i) => <li key={i}>{line}</li>)}
              </ul>
            )}
          </section>
        </aside>
      </div>

      {toast && <div role="status" className={'toast' + (toast.bad ? ' bad' : '')}>{toast.text}</div>}
    </>
  );
}
