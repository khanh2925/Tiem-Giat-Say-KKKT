import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { PageHeader, Modal, Loading, ErrorBox, useToast } from '../../components/common/ui';
import { api } from '../../services/api';
import { ORDER_STATUS } from '../../constants/status';
import { vnd, orderCode, dateTime, initials, shipText, slotText } from '../../utils/format';
import './ChiTietDon.css';
import { readPhoto } from '../../utils/image';
import { useBase } from '../../context/AuthContext';

const UNIT = { KG: 'kg', ITEM: 'món' };
// Các bước tiến trình, mỗi bước gồm các trạng thái thuộc về nó (đơn gửi tại quầy không có bước Giao hàng)
const STEPS = [
  { label: 'Tiếp nhận', statuses: ['PENDING', 'PENDING_PAYMENT'] },
  { label: 'Giặt sấy', statuses: ['PROCESSING'] },
  { label: 'Chờ trả', statuses: ['READY_FOR_PICKUP'] },
  { label: 'Giao hàng', statuses: ['DELIVERING', 'FAILED'], ship: true },
  // Đã giao mà chưa thu tiền (SHIPPED): bước Giao hàng đã xong, bước cuối hiện là "Thu tiền"
  { label: 'Hoàn tất', statuses: ['SHIPPED', 'COMPLETED'] }
];

// Việc tiếp theo của đơn: text = hướng dẫn; to + label = nút chuyển sang bước sau.
// Bước do việc khác tự chuyển (shipper lấy/giao, thu tiền) thì chỉ có hướng dẫn, không có nút.
// Khách trả tiền một lần khi nhận lại đồ (R9): tại quầy thì thu ở bước Chờ trả, giao tận nhà thì shipper xác nhận chuyển khoản.
function nextStep(o, paid) {
  switch (o.status) {
    case 'PENDING': return o.isPickup
      ? { text: 'Chờ shipper lấy đồ về tiệm. Khách tự mang đồ tới thì bấm nút bên cạnh: lượt shipper lấy được đóng, đơn trừ phí chiều lấy.', label: 'Khách tự mang tới', to: 'PENDING_PAYMENT', soft: true,
          ask: 'Khách tự mang đồ tới tiệm? Lượt shipper lấy sẽ được đóng và đơn trừ phí chiều lấy.' }
      : { text: 'Khách mang đồ tới thì nhận đồ rồi cân, kiểm.', label: 'Đã nhận đồ', to: 'PENDING_PAYMENT' };
    case 'PENDING_PAYMENT': return { text: 'Cân, kiểm, chụp ảnh xong thì chốt giá và đưa đồ vào giặt.', label: 'Chốt giá, bắt đầu giặt', to: 'PROCESSING' };
    case 'PROCESSING': return { text: 'Giặt sấy xong thì báo để trả đồ.', label: 'Giặt xong', to: 'READY_FOR_PICKUP' };
    case 'READY_FOR_PICKUP':
      if (o.isDelivery && o.receiverStreet) return { text: 'Chờ shipper nhận chuyến giao' + (o.returnDate ? ` (khách hẹn ${slotText(o.returnDate, o.returnSessionName)})` : '') + '. Khách tới quầy lấy thì thu tiền ở khung Tiền: đơn thôi giao tận nhà và trừ phí chiều giao.' };
      return paid ? { text: 'Đã thu tiền, trả đồ cho khách.', label: 'Khách đã nhận đồ', to: 'COMPLETED' }
        : { text: 'Khách tới lấy thì thu tiền ở khung Tiền, thu xong đơn tự hoàn tất.' };
    case 'DELIVERING': return { text: 'Shipper đang giao. Shipper xác nhận khách đã chuyển khoản thì đơn hoàn tất.' };
    case 'SHIPPED': return paid ? { text: 'Đã giao và đã thu tiền.', label: 'Hoàn tất', to: 'COMPLETED' }
      : { text: 'Đã giao nhưng chưa thu tiền. Khách chuyển khoản xong thì xác nhận ở khung Tiền, đơn tự hoàn tất.' };
    case 'FAILED': return { text: 'Giao chưa được, hẹn khách ca giao sau.', label: 'Hẹn ca giao lại', to: 'READY_FOR_PICKUP' };
    default: return null;
  }
}

export default function ChiTietDon() {
  const base = useBase();   // '/admin' hoặc '/employee'
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [payment, setPayment] = useState(null);
  const [services, setServices] = useState([]);
  const [methods, setMethods] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [toast, showToast] = useToast();

  const [newItem, setNewItem] = useState(null);   // hộp thêm dịch vụ: { serviceId, quantity, itemCondition }
  const [photo, setPhoto] = useState(null);       // hộp thêm ảnh: { imgUrl, note }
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

  if (loadError) return <div className="page"><ErrorBox text={loadError} /></div>;
  if (!order) return <div className="page"><Loading /></div>;

  const editable = ['PENDING', 'PENDING_PAYMENT'].includes(order.status) && !payment;
  const steps = STEPS.filter(s => order.isDelivery || !s.ship);
  const stepIndex = steps.findIndex(s => s.statuses.includes(order.status));
  const next = nextStep(order, !!payment);
  const goTo = (status) => run(() => api.put(`/api/orders/${id}/status?status=${status}`), `Đã chuyển: ${ORDER_STATUS[status].label}`);
  const cancel = () => window.confirm('Hủy đơn này? Đơn hủy không làm tiếp được.') && goTo('CANCELLED');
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
    if (!window.confirm(`Xóa "${item.serviceName}" khỏi đơn? (đã gọi xác nhận với khách)`)) return;
    run(() => api.del(`/api/orders/${id}/details/${item.detailId}`), 'Đã xóa dịch vụ');
  };
  const addItem = async () => {
    if (!newItem.serviceId) return showToast('Chọn dịch vụ cần thêm', true);
    const ok = await run(() => api.post(`/api/orders/${id}/details`, { ...newItem, quantity: Number(newItem.quantity) }), 'Đã thêm dịch vụ');
    if (ok) setNewItem(null);
  };

  // ----- Ảnh tiếp nhận: chọn từ máy (dataURL) hoặc dán đường dẫn -----
  const pickPhoto = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (file) setPhoto({ ...photo, imgUrl: await readPhoto(file) });
  };
  const addPhoto = async () => {
    if (!photo.imgUrl.trim()) return showToast('Chọn ảnh hoặc dán đường dẫn ảnh', true);
    const ok = await run(() => api.post(`/api/orders/${id}/images`, photo), 'Đã thêm ảnh');
    if (ok) setPhoto(null);
  };
  const isDataUrl = photo?.imgUrl.startsWith('data:');

  // ----- Thanh toán: thu khi khách nhận lại đồ (Chờ trả tại quầy, hoặc Đã giao mà chưa thu); backend tự chuyển đơn sang Hoàn tất -----
  const chosenMethod = methods.find(m => m.id === pay.methodId);
  const shipHome = order.isDelivery && order.receiverStreet;
  const canPay = (order.status === 'READY_FOR_PICKUP' || order.status === 'SHIPPED') && !payment;
  // Đơn hẹn giao tận nhà mà khách tới quầy lấy: backend bỏ chiều giao, trừ phí chiều đó rồi mới thu
  const atCounter = shipHome && order.status === 'READY_FOR_PICKUP';
  const payAmount = order.totalPrice - (atCounter ? order.shippingFee / (order.isPickup ? 2 : 1) : 0);
  const confirmPay = () => {
    if (!pay.methodId) return showToast('Chọn phương thức thanh toán', true);
    if (atCounter && !window.confirm(`Khách tới quầy lấy đồ? Đơn sẽ thôi giao tận nhà, trừ phí chiều giao, thu ${vnd(payAmount)}.`)) return;
    run(async () => {
      await api.post('/api/payments', { orderId: order.id, paymentMethodId: pay.methodId, transactionId: pay.transactionId || null });
    }, 'Đã thu tiền, đơn hoàn tất');
  };

  const meta = [shipText(order),
    order.pickupDate && !order.receivedDate && `Hẹn ${order.isPickup ? 'lấy' : 'mang tới'} ${slotText(order.pickupDate, order.pickupSessionName)}`,
    order.returnDate && !order.returnedDate && `Hẹn giao ${slotText(order.returnDate, order.returnSessionName)}`,
    order.receivedDate && `Nhận ${dateTime(order.receivedDate)}`,
    order.returnedDate && `Trả ${dateTime(order.returnedDate)}`].filter(Boolean).join(' · ');

  return (
    <div className="page">
      <PageHeader title={<span className="ct-title">
          <Link to={base + '/don-hang'} className="btn btn-sm btn-quiet ct-back" aria-label="Về danh sách đơn" title="Về danh sách đơn"><Icon name="back" size={18} /></Link>
          Đơn {orderCode(order.id)}
        </span>}
        sub={<><StatusChip status={order.status} /> {payment && <span className="chip chip-ok">Đã thu tiền</span>} {meta}</>} />

      {/* Tiến trình + việc tiếp theo: làm xong bước này mới sang bước sau */}
      <section className="card ct-flow">
        <ol className="ct-steps" aria-label="Tiến trình">
          {steps.map((s, i) => (
            <li key={s.label} className={(i <= stepIndex ? 'done' : '') + (i === stepIndex ? ' now' : '')}>{order.status === 'SHIPPED' && i === stepIndex ? 'Thu tiền' : s.label}</li>
          ))}
        </ol>
        {next && (
          <div className="ct-next">
            <span className="small ct-grow"><strong>Tiếp theo:</strong> {next.text}</span>
            {editable && <button type="button" className="btn btn-sm btn-quiet" onClick={cancel}>Hủy đơn</button>}
            {next.to && <button type="button" className={'btn ' + (next.soft ? '' : 'btn-primary')} onClick={() => (!next.ask || window.confirm(next.ask)) && goTo(next.to)}>{next.label}<Icon name="next" size={16} /></button>}
          </div>
        )}
      </section>

      <div className="ct">
        <div className="col ct-stack">
          {/* Đồ trong đơn */}
          <section className="card">
            <div className="ct-head">
              <h2 className="section-title">Đồ trong đơn</h2>
              {!editable && <span className="chip chip-gray">Đã khóa sửa</span>}
              {editable && (
                <button type="button" className="btn btn-sm" onClick={() => setNewItem({ serviceId: '', quantity: 1, itemCondition: '' })}>
                  <Icon name="plus" size={14} />Thêm dịch vụ
                </button>
              )}
            </div>

            {/* Đơn nhiều món thì danh sách cuộn trong khung, trang vẫn vừa một màn */}
            <div className="ct-items">
            {order.items.map(item => (
              <div key={item.detailId} className="ct-item">
                <img src={services.find(s => s.id === item.serviceId)?.imageUrl} alt="" />
                <div className="ct-grow">
                  <div className="b small">{item.serviceName}</div>
                  {editable ? (
                    <input className="ct-cond" defaultValue={item.itemCondition || ''} placeholder="Ghi tình trạng: vết bẩn, rách, sứt chỉ…"
                      aria-label={`Tình trạng ${item.serviceName}`} onBlur={e => saveCondition(item, e.target.value.trim())} />
                  ) : <span className="xs muted">{item.itemCondition || 'Không ghi chú tình trạng'}</span>}
                </div>
                <span className="ct-qty">
                  {editable && <button type="button" aria-label="Giảm" onClick={() => changeQty(item, item.unit === 'KG' ? -0.5 : -1)}>−</button>}
                  <span>{item.quantity} {UNIT[item.unit]}</span>
                  {editable && <button type="button" aria-label="Tăng" onClick={() => changeQty(item, item.unit === 'KG' ? 0.5 : 1)}>+</button>}
                </span>
                <strong className="small ct-sub">{vnd(item.subtotal)}</strong>
                {editable && <button type="button" className="ct-del" aria-label={`Xóa ${item.serviceName}`} onClick={() => removeItem(item)}><Icon name="trash" size={15} /></button>}
              </div>
            ))}
            </div>
          </section>

          {/* Ảnh tiếp nhận */}
          <section className="card card-pad col">
            <div className="row">
              <h2 className="section-title">Ảnh tiếp nhận <span className="xs muted">· {order.images.length} ảnh</span></h2>
              <span className="spacer" />
              <button type="button" className="btn btn-sm" onClick={() => setPhoto({ imgUrl: '', note: '' })}><Icon name="camera" size={14} />Thêm ảnh</button>
            </div>
            <div className="row ct-photos">
              {order.images.length === 0 && <p className="small muted">Chưa có ảnh nào.</p>}
              {order.images.map(img => (
                <div key={img.id} className="ct-photo">
                  <a href={img.imgUrl} target="_blank" rel="noreferrer"><img src={img.imgUrl} alt={img.note || 'Ảnh tiếp nhận'} /></a>
                  <span className="xs muted ct-grow">{img.note || 'Không ghi chú'}</span>
                  <button type="button" className="ct-del" aria-label="Xóa ảnh"
                    onClick={() => window.confirm('Xóa ảnh này?') && run(() => api.del(`/api/orders/${id}/images/${img.id}`), 'Đã xóa ảnh')}>
                    <Icon name="x" size={14} />
                  </button>
                </div>
              ))}
            </div>
          </section>
          {/* Nhật ký: backend ghi các thay đổi vào ghi chú đơn, mỗi dòng 1 việc */}
          <section className="card card-pad col">
            <h2 className="section-title">Ghi chú & nhật ký</h2>
            {logLines.length === 0 ? <p className="small muted">Chưa có ghi chú.</p> : (
              <ul className="col small ct-log">
                {logLines.map((line, i) => <li key={i}>{line}</li>)}
              </ul>
            )}
          </section>
        </div>

        <aside className="col ct-stack">
          {/* Khách */}
          <section className="card card-pad row ct-cust">
            <span className="avatar">{initials(order.customerName)}</span>
            <div className="ct-grow">
              <p className="b">{order.customerName} <span className="muted">· {order.customerPhone}</span></p>
              <span className="xs muted">
                {order.receiverStreet
                  ? `${order.receiverPhone && order.receiverPhone !== order.customerPhone ? `Người nhận ${order.receiverName || ''} ${order.receiverPhone} · ` : ''}${order.receiverStreet}, ${order.deliveryAreaName || ''}`
                  : 'Gửi và nhận đồ tại quầy'}
                {order.receivingStaffName && ` · NV nhận: ${order.receivingStaffName}`}
              </span>
            </div>
            <a href={`tel:${order.customerPhone}`} className="btn btn-sm">Gọi</a>
          </section>

          {/* Tiền + thanh toán */}
          <section className="card card-pad col">
            <h2 className="section-title">Tiền</h2>
            <div className="ct-money"><span className="ink2">Dịch vụ</span><span>{vnd(itemsTotal)}</span></div>
            <div className="ct-money"><span className="ink2">Phí giao nhận</span><span>{vnd(order.shippingFee)}</span></div>
            {order.discountAmount > 0 && (
              <div className="ct-money">
                <span className="ink2">Khuyến mãi {order.promotionName ? `(${order.promotionName})` : ''}</span>
                <span style={{ color: 'var(--brand-deep)' }}>−{vnd(order.discountAmount)}</span>
              </div>
            )}
            <div className="ct-money ct-total"><span className="b">Tổng</span><strong>{vnd(order.totalPrice)}</strong></div>

            {payment ? (
              <div className="small ct-paid">
                Đã thu {vnd(payment.amount)} · {payment.paymentMethodName} · {dateTime(payment.paymentDate)}
                {payment.transactionId && <> · Mã GD <span className="mono">{payment.transactionId}</span></>}
              </div>
            ) : !canPay ? (
              order.status !== 'CANCELLED' && <p className="xs muted">{shipHome ? 'Khách chuyển khoản khi shipper giao đồ.' : 'Thu tiền khi khách tới nhận lại đồ.'}</p>
            ) : (
              <div className="ct-pay">
                <div className="ct-methods" role="radiogroup" aria-label="Phương thức thanh toán">
                  {methods.map(m => (
                    <button key={m.id} type="button" role="radio" aria-checked={pay.methodId === m.id} className={pay.methodId === m.id ? 'on' : ''}
                      onClick={() => setPay({ ...pay, methodId: m.id })}>{m.name}</button>
                  ))}
                </div>
                {chosenMethod && chosenMethod.name !== 'Tiền mặt' && (
                  <input className="in" placeholder="Mã giao dịch (nếu có)" aria-label="Mã giao dịch"
                    value={pay.transactionId} onChange={e => setPay({ ...pay, transactionId: e.target.value })} />
                )}
                <button type="button" className="btn btn-action btn-wide" onClick={confirmPay}>
                  <Icon name="card" size={16} />{atCounter ? 'Khách tới quầy lấy: thu ' : 'Thu '}{vnd(payAmount)}{order.status === 'SHIPPED' ? '' : ' và trả đồ'}
                </button>
              </div>
            )}
          </section>

        </aside>
      </div>

      {/* Hộp thêm dịch vụ (chỉ sau khi đã gọi khách) */}
      {newItem && (
        <Modal title="Thêm dịch vụ" onClose={() => setNewItem(null)}
          footer={<>
            <button type="button" className="btn" onClick={() => setNewItem(null)}>Hủy</button>
            <button type="button" className="btn btn-primary" onClick={addItem}>Lưu</button>
          </>}>
          <p className="small ct-warn">Đã gọi xác nhận với khách {order.customerPhone} chưa? Chỉ thêm khi khách đồng ý.</p>
          <div>
            <label className="lbl" htmlFor="ct-service">Dịch vụ</label>
            <select id="ct-service" className="in" value={newItem.serviceId} onChange={e => setNewItem({ ...newItem, serviceId: e.target.value })}>
              <option value="">Chọn dịch vụ…</option>
              {services.map(s => <option key={s.id} value={s.id}>{s.name} · {vnd(s.price)}/{UNIT[s.unit]}</option>)}
            </select>
          </div>
          <div className="grid-form">
            <div>
              <label className="lbl" htmlFor="ct-qty">Số lượng</label>
              <input id="ct-qty" className="in" type="number" min="0.5" step="0.5"
                value={newItem.quantity} onChange={e => setNewItem({ ...newItem, quantity: e.target.value })} />
            </div>
            <div>
              <label className="lbl" htmlFor="ct-cond">Tình trạng</label>
              <input id="ct-cond" className="in" placeholder="Nếu có"
                value={newItem.itemCondition} onChange={e => setNewItem({ ...newItem, itemCondition: e.target.value })} />
            </div>
          </div>
        </Modal>
      )}

      {/* Hộp thêm ảnh tiếp nhận: chọn ảnh từ máy hoặc dán đường dẫn */}
      {photo && (
        <Modal title="Thêm ảnh tiếp nhận" onClose={() => setPhoto(null)}
          footer={<>
            <button type="button" className="btn" onClick={() => setPhoto(null)}>Hủy</button>
            <button type="button" className="btn btn-primary" onClick={addPhoto}>Lưu</button>
          </>}>
          <label className="btn">
            <Icon name="camera" size={16} />Chọn ảnh từ máy
            <input type="file" accept="image/*" hidden onChange={pickPhoto} />
          </label>
          <div>
            <label className="lbl" htmlFor="ct-url">Hoặc dán đường dẫn ảnh</label>
            <input id="ct-url" className="in" placeholder="https://…" value={isDataUrl ? '' : photo.imgUrl}
              onChange={e => setPhoto({ ...photo, imgUrl: e.target.value })} />
          </div>
          {photo.imgUrl && <img src={photo.imgUrl} alt="Ảnh sắp lưu" className="ct-preview" />}
          <div>
            <label className="lbl" htmlFor="ct-note">Ghi chú</label>
            <input id="ct-note" className="in" placeholder="Vết bẩn, rách… (nếu có)"
              value={photo.note} onChange={e => setPhoto({ ...photo, note: e.target.value })} />
          </div>
        </Modal>
      )}

      {toast}
    </div>
  );
}
