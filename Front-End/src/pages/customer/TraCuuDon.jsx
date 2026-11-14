import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { OrderSummary, OrderItems } from './KhachChung';
import { shipText } from '../../utils/format';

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

  const done = order?.status === 'COMPLETED';

  return (
    <div className="kh-page narrow">
      {/* Không đặt tiêu đề: ô nhập tự nói lên việc của trang, kèm 1 dòng hướng dẫn */}
      <div className="card kh-card">
      <form className="kh-form-row" onSubmit={search}>
        <label className="field"><span className="lbl">Mã đơn</span>
          <input className="in mono" required value={code} onChange={e => setCode(e.target.value)} placeholder="VD: DH-0004" />
        </label>
        <label className="field"><span className="lbl">Số điện thoại</span>
          <input className="in" required type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="VD: 0901 000 001" />
        </label>
        <button type="submit" className="btn btn-primary" disabled={loading}><Icon name="search" size={18} />{loading ? 'Đang tìm…' : 'Tra cứu'}</button>
      </form>
      <p className="xs muted">Không cần đăng nhập: nhập mã đơn trên phiếu nhận đồ và số điện thoại lúc đặt.</p>
      </div>

      {notFound && (
        <div className="card kh-card">
          <h2 className="section-title">Không tìm thấy đơn “{code.trim()}” với số điện thoại này</h2>
          <p className="small muted">Kiểm tra lại mã trên phiếu nhận đồ, hoặc gọi hotline 0909 686 868 nếu đơn gửi bằng số khác.</p>
        </div>
      )}

      {order && (
        <>
          <OrderSummary order={order} />
          <OrderItems order={order}>
            <p className="small muted">{shipText(order) + (order.deliveryAreaName && (order.isPickup || order.isDelivery) ? ' · ' + order.deliveryAreaName : '')}</p>
            {order.note && <p className="kh-note">{order.note}</p>}
            {done
              ? <p className="kh-note ok"><Icon name="check" size={16} />Đơn đã hoàn tất.</p>
              : <p className="small muted">Bạn trả tiền một lần khi nhận lại đồ (tiền mặt tại quầy hoặc quét VietQR).</p>}
          </OrderItems>
          {done && user?.roleName === 'CUSTOMER' && <Link to="/danh-gia" className="btn btn-primary btn-lg">Đánh giá đơn này</Link>}
        </>
      )}
    </div>
  );
}
