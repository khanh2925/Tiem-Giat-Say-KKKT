import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { ORDER_STATUS } from '../../constants/status';
import { vnd, orderCode, dateTime } from '../../utils/format';
import './TraCuuDon.css';

const UNIT = { KG: 'kg', ITEM: 'món' };
const STEPS = ['Đã đặt lịch', 'Tiệm đã nhận đồ', 'Đang giặt sấy', 'Sẵn sàng giao / nhận', 'Hoàn tất'];
// Trạng thái đơn -> bước đang làm (các bước trước đó đã xong)
const CUR_STEP = { PENDING: 1, PENDING_PAYMENT: 2, PROCESSING: 2, READY_FOR_PICKUP: 3, DELIVERING: 3, SHIPPED: 4, COMPLETED: 5 };

const digits = (s) => String(s || '').replace(/\D/g, '');

// Màn Tra cứu đơn: không cần đăng nhập, nhập mã đơn + số điện thoại đặt đơn
export default function TraCuuDon() {
  const { user } = useAuth();
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState(user?.phoneNumber || '');
  const [order, setOrder] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(false);

  // GET /api/orders/{id} rồi so số điện thoại với SĐT khách hoặc người nhận của đơn
  async function search(e) {
    e.preventDefault();
    const id = Number(digits(code));
    setOrder(null); setNotFound(false);
    if (!id) return setNotFound(true);
    setLoading(true);
    try {
      const o = await api.get('/api/orders/' + id);
      const ok = [o.customerPhone, o.receiverPhone].some(p => p && digits(p) === digits(phone));
      ok ? setOrder(o) : setNotFound(true);
    } catch {
      setNotFound(true);
    }
    setLoading(false);
  }

  const cur = order ? CUR_STEP[order.status] : null;   // undefined nếu đơn bị hủy / giao thất bại
  const done = order?.status === 'COMPLETED';

  return (
    <div className="tcd">
      <form className="card tcd-form" onSubmit={search}>
        <h1>Tra cứu đơn</h1>
        <p className="small muted">Không cần đăng nhập. Nhập mã đơn trên phiếu nhận đồ và số điện thoại lúc đặt.</p>
        <div className="tcd-fields">
          <label className="field"><span className="lbl">Mã đơn</span>
            <input className="in mono" required value={code} onChange={e => setCode(e.target.value)} placeholder="VD: DH-0004" />
          </label>
          <label className="field"><span className="lbl">Số điện thoại</span>
            <input className="in" required type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="VD: 0901 000 001" />
          </label>
          <button type="submit" className="btn btn-primary" disabled={loading}><Icon name="search" size={18} />{loading ? 'Đang tìm…' : 'Tra cứu'}</button>
        </div>
      </form>

      {notFound && (
        <div className="card card-pad col">
          <strong>Không tìm thấy đơn “{code.trim()}” với số điện thoại này</strong>
          <span className="small muted">Kiểm tra lại mã trên phiếu nhận đồ, hoặc gọi hotline 0909 686 868 nếu đơn gửi bằng số khác.</span>
        </div>
      )}

      {order && (
        <div className="tcd-result">
          <section className="tcd-hero">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <h2 className="mono">{orderCode(order.id)}</h2>
              <StatusChip status={order.status} />
            </div>
            <p className="tcd-headline">{ORDER_STATUS[order.status]?.label || order.status}</p>
            <p className="small">{order.isPickup ? 'Giao nhận tận nơi' + (order.deliveryAreaName ? ' · ' + order.deliveryAreaName : '') : 'Nhận và trả tại quầy'}</p>
          </section>

          {cur !== undefined && (
            <section className="card card-pad">
              <h3 style={{ fontSize: 14, marginBottom: 12 }}>Tiến trình</h3>
              <ol className="tcd-steps">
                {STEPS.map((label, i) => {
                  const state = i < cur ? 'done' : i === cur ? 'cur' : '';
                  const time = i === 1 ? order.receivedDate : i === 4 ? order.returnedDate : null;
                  return (
                    <li key={label} className={state}>
                      <span className="tcd-dot" />
                      <span className="col" style={{ gap: 2 }}>
                        <span className="tcd-label">{label}</span>
                        {time && <span className="small muted">{dateTime(time)}</span>}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}

          <section className="card card-pad col small">
            <h3 style={{ fontSize: 14 }}>Đồ đã gửi</h3>
            {order.items.map(l => (
              <div key={l.detailId} className="row">
                <span>{l.serviceName} × {l.quantity} {UNIT[l.unit] || l.unit}</span><span className="spacer" />{vnd(l.subtotal)}
              </div>
            ))}
            {order.shippingFee > 0 && <div className="row"><span>Phí giao nhận</span><span className="spacer" />{vnd(order.shippingFee)}</div>}
            {order.note && <p className="muted">{order.note}</p>}
            <div className="row tcd-total">
              <span>{done ? 'Tổng' : 'Tạm tính'}</span><span className="spacer" /><strong>{vnd(order.totalPrice)}</strong>
            </div>
            <span className={done ? 'b' : 'muted'} style={done ? { color: 'var(--ok-ink)' } : null}>
              {done ? 'Đơn đã hoàn tất.' : 'Bạn trả tiền một lần khi nhận lại đồ (tiền mặt tại quầy hoặc quét VietQR).'}
            </span>
          </section>

          {done && user?.roleName === 'CUSTOMER' && <Link to="/danh-gia" className="btn btn-primary btn-lg">Đánh giá đơn này</Link>}
        </div>
      )}
    </div>
  );
}
