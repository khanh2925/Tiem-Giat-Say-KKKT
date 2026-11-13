import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth, useBase } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { Tabs, SearchBox, Loading, Empty, ErrorBox, useToast } from '../../components/common/ui';
import { orderCode, dateTime, initials } from '../../utils/format';
import './NhanVienMobile.css';

// 3 nhóm việc của nhân viên quầy, mỗi nhóm ứng với các trạng thái đơn
const TABS = [
  { key: 'CHECK', label: 'Chờ kiểm', statuses: ['PENDING', 'PENDING_PAYMENT'] },
  { key: 'WASH', label: 'Đang giặt', statuses: ['PROCESSING'] },
  { key: 'READY', label: 'Sẵn sàng', statuses: ['READY_FOR_PICKUP'] }
];

// "Áo vest ×1 món, Giặt sấy ×3,5 kg" (số lượng/kg, không phải tiền)
function itemsText(items) {
  return items.map((i) => `${i.serviceName} ×${i.quantity.toLocaleString('vi-VN')} ${i.unit === 'KG' ? 'kg' : 'món'}`).join(', ');
}

export default function NVHomNay() {
  const base = useBase();   // '/admin' hoặc '/employee'
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [tab, setTab] = useState('CHECK');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, showToast] = useToast();

  // Tải toàn bộ đơn 1 lần rồi chia nhóm ở máy
  function load() {
    api.get('/api/orders')
      .then(setOrders)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }
  useEffect(() => {
    load();
    if (location.state?.msg) showToast(location.state.msg); // lời báo từ màn Kiểm đồ
  }, []);

  // Chuyển đơn sang trạng thái kế tiếp
  async function changeStatus(order, status, msg) {
    try {
      await api.put(`/api/orders/${order.id}/status?status=${status}`);
      showToast(`${orderCode(order.id)}: ${msg}`);
      load();
    } catch (e) {
      showToast(e.message, true);
    }
  }

  // Lọc theo tab và theo ô tìm (mã đơn, tên, SĐT)
  const keyword = q.trim().toLowerCase();
  const matches = (o) => !keyword || [orderCode(o.id), o.customerName, o.customerPhone].some((s) => (s || '').toLowerCase().includes(keyword));
  const current = TABS.find((t) => t.key === tab);
  const list = orders.filter((o) => current.statuses.includes(o.status) && matches(o));
  const tabItems = TABS.map((t) => ({ ...t, count: orders.filter((o) => t.statuses.includes(o.status)).length }));
  const today = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' });

  return (
    <>
      <header className="m-panel">
        <div className="m-head">
          <div className="m-head-text">
            <span className="sub">Nhân viên quầy · {today}</span>
            <h1>Chào {user?.name}</h1>
          </div>
          <span className="m-avatar">{initials(user?.name)}</span>
        </div>
        <SearchBox value={q} onChange={setQ} placeholder="Mã đơn, tên hoặc SĐT khách" />
        <Tabs items={tabItems} value={tab} onChange={setTab} />
      </header>

      <div className="m-list">
        {loading && <Loading />}
        <ErrorBox text={error} />
        {!loading && !error && list.length === 0 && (
          <>
            <Empty text={keyword ? `Không có đơn khớp “${q}”.` : 'Không có đơn nào ở mục này.'} />
            {keyword && <button className="btn btn-sm m-empty-act" onClick={() => setQ('')}>Xóa tìm kiếm</button>}
          </>
        )}

        {list.map((o) => (
          <article key={o.id} className="m-card">
            <div className="row">
              <span className="mono xs muted">{orderCode(o.id)}</span>
              <span className="spacer" />
              <StatusChip status={o.status} />
            </div>
            <div className="m-card-title">
              <strong>{o.customerName || o.receiverName}</strong>
              <span className="small ink2">{itemsText(o.items)}</span>
            </div>
            <div className="row xs ink2">
              <Icon name={o.receiverStreet ? 'map' : 'store'} size={14} />
              {o.receiverStreet ? `Lấy/giao tại ${o.receiverStreet}` : 'Khách mang đến quầy'}
              {o.receivedDate && ` · nhận ${dateTime(o.receivedDate)}`}
            </div>
            <div className="m-actions">
              <a className="btn m-icon" href={`tel:${o.customerPhone || o.receiverPhone}`} aria-label="Gọi khách"><Icon name="phone" size={18} /></a>
              {tab === 'CHECK' && (
                <button className="btn btn-primary" onClick={() => navigate(`${base}/kiem-do/${o.id}`)}>Bắt đầu kiểm đồ <Icon name="next" size={16} /></button>
              )}
              {tab === 'WASH' && (
                <button className="btn btn-primary" onClick={() => changeStatus(o, 'READY_FOR_PICKUP', 'đã giặt xong, chờ trả')}>Giặt xong, sẵn sàng trả</button>
              )}
              {tab === 'READY' && (o.receiverStreet
                ? <span className="small muted m-note">Chờ shipper giao tận nhà</span>
                : <button className="btn btn-primary" onClick={() => changeStatus(o, 'COMPLETED', 'khách đã nhận đồ')}>Khách đã nhận đồ</button>
              )}
            </div>
          </article>
        ))}
      </div>

      {toast}
    </>
  );
}
