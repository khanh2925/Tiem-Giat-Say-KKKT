import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import { SUPPORT_STATUS, ORDER_STATUS } from '../../constants/status';
import { orderCode, dateTime } from '../../utils/format';
import './KhachTrang.css';

// Chủ đề chọn nhanh, dùng làm tiêu đề yêu cầu
const TOPICS = ['Hỏi tiến độ', 'Đổi lịch giao', 'Chất lượng giặt', 'Thanh toán', 'Khác'];
const EMPTY_FORM = { orderId: '', title: '', content: '' };

export default function KhachHoTro() {
  const { user } = useAuth();
  const [requests, setRequests] = useState(null);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [selId, setSelId] = useState(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErr, setFormErr] = useState('');
  const [sending, setSending] = useState(false);

  // Tải yêu cầu hỗ trợ (mới nhất trước) và đơn của khách để chọn đơn liên quan
  const load = () => api.get(`/api/support-requests/customer/${user.id}`)
    .then(list => setRequests(list.sort((a, b) => b.id - a.id)))
    .catch(e => setError(e.message));

  useEffect(() => {
    load();
    api.get(`/api/orders/customer/${user.id}`).then(list => setOrders(list.sort((a, b) => b.id - a.id))).catch(() => {});
  }, [user.id]);

  if (error) return <p className="err">{error}</p>;
  if (!requests) return <p className="empty">Đang tải…</p>;

  const current = requests.find(r => r.id === selId) || requests[0];
  const set = (k, v) => { setForm({ ...form, [k]: v }); setFormErr(''); };

  const openNew = () => { setCreating(true); setForm(EMPTY_FORM); setFormErr(''); };
  const pick = (id) => { setSelId(id); setCreating(false); };

  // Gửi yêu cầu mới
  const send = async () => {
    if (!form.title) { setFormErr('Chọn một chủ đề để tiệm chuyển đúng người.'); return; }
    if (!form.content.trim()) { setFormErr('Nhập nội dung cần hỗ trợ.'); return; }
    setSending(true);
    try {
      const created = await api.post('/api/support-requests', {
        customerId: user.id, orderId: form.orderId ? Number(form.orderId) : null, title: form.title, content: form.content.trim()
      });
      await load();
      setCreating(false);
      setSelId(created.id);
    } catch (e) { setFormErr(e.message); }
    setSending(false);
  };

  return (
    <div className={'kh-split' + (selId || creating ? ' has-detail' : '')}>
      <aside className="card kh-list">
        <div className="kh-list-head">
          <div>
            <h1>Hỗ trợ</h1>
            <p className="small muted">Tiệm trả lời trong 30 phút giờ làm việc (8–21h).</p>
          </div>
          <button className="btn btn-primary" onClick={openNew}><Icon name="plus" size={16} />Tạo yêu cầu</button>
        </div>
        <h2 className="kh-group">Yêu cầu của tôi · {requests.length}</h2>
        {requests.length === 0 && <p className="empty small">Bạn chưa gửi yêu cầu nào.</p>}
        {requests.map(r => {
          const st = SUPPORT_STATUS[r.status] || { customerLabel: r.status, cls: 'chip-gray' };
          return (
            <button key={r.id} className={'kh-item' + (!creating && current && r.id === current.id ? ' on' : '')} onClick={() => pick(r.id)}>
              <span className="row">
                <span className="code">YC-{r.id}{r.orderId ? ' · ' + orderCode(r.orderId) : ''}</span>
                <span className="spacer" /><span className={'chip ' + st.cls}>{st.customerLabel}</span>
              </span>
              <strong>{r.title}</strong>
              <span className="xs muted">{dateTime(r.createdAt)}</span>
            </button>
          );
        })}
      </aside>

      <section className="kh-detail">
        <button className="btn btn-sm kh-back" onClick={() => { setSelId(null); setCreating(false); }}><Icon name="back" size={16} />Danh sách yêu cầu</button>

        {/* Form tạo yêu cầu */}
        {creating && (
          <div className="card card-pad col" style={{ gap: 16 }}>
            <div>
              <h2>Tạo yêu cầu hỗ trợ</h2>
              <p className="small muted">Chọn đơn liên quan và chủ đề để tiệm chuyển đúng người xử lý.</p>
            </div>
            <label>
              <span className="lbl">Đơn liên quan</span>
              <select className="in" value={form.orderId} onChange={e => set('orderId', e.target.value)}>
                <option value="">Không liên quan đơn nào</option>
                {orders.map(o => <option key={o.id} value={o.id}>{orderCode(o.id)} · {ORDER_STATUS[o.status]?.label || o.status}</option>)}
              </select>
            </label>
            <div>
              <span className="lbl">Chủ đề *</span>
              <div className="row" style={{ flexWrap: 'wrap' }}>
                {TOPICS.map(t => <button key={t} className={'kh-pick' + (form.title === t ? ' on' : '')} onClick={() => set('title', t)}>{t}</button>)}
              </div>
            </div>
            <label>
              <span className="lbl">Nội dung *</span>
              <textarea className="in" value={form.content} onChange={e => set('content', e.target.value)} placeholder="Mô tả vấn đề, tiệm sẽ trả lời trong 30 phút giờ làm việc" />
            </label>
            {formErr && <p className="err" role="alert">{formErr}</p>}
            <div className="row">
              <button className="btn btn-primary" onClick={send} disabled={sending}>{sending ? 'Đang gửi…' : 'Gửi yêu cầu'}</button>
              <button className="btn" onClick={() => setCreating(false)}>Hủy</button>
            </div>
          </div>
        )}

        {!creating && !current && <p className="card empty">Chưa có yêu cầu nào. Bấm "Tạo yêu cầu" nếu bạn cần tiệm giúp.</p>}

        {/* Chi tiết yêu cầu + phản hồi của tiệm */}
        {!creating && current && (
          <div className="card card-pad col" style={{ gap: 16 }}>
            <div className="row" style={{ flexWrap: 'wrap', gap: 12 }}>
              <span className="mono">YC-{current.id}</span>
              <span className={'chip ' + (SUPPORT_STATUS[current.status]?.cls || 'chip-gray')}>{SUPPORT_STATUS[current.status]?.customerLabel || current.status}</span>
              <span className="small muted">Gửi {dateTime(current.createdAt)}</span>
              {current.orderId && <Link to="/don-cua-toi" className="small" style={{ marginLeft: 'auto' }}>Xem đơn {orderCode(current.orderId)}</Link>}
            </div>
            <h2>{current.title}</h2>
            <div className="kh-msg">
              <span className="xs muted"><strong>Bạn</strong> · {dateTime(current.createdAt)}</span>
              {current.content}
            </div>
            {current.response
              ? <div className="kh-msg shop">
                  <span className="xs muted"><strong>Tiệm KKKT{current.handledByName ? ' – ' + current.handledByName : ''}</strong>{current.resolvedAt && ' · ' + dateTime(current.resolvedAt)}</span>
                  {current.response}
                </div>
              : <p className="small muted" role="status">Tiệm chưa trả lời. Thường trong 30 phút giờ làm việc.</p>}
            {(current.status === 'RESOLVED' || current.status === 'CLOSED') && (
              <div className="row" style={{ flexWrap: 'wrap', paddingTop: 12, borderTop: '1px solid var(--rule)' }}>
                <span className="small" style={{ color: 'var(--ok-ink)', display: 'flex', gap: 6, alignItems: 'center' }}><Icon name="check" size={16} />Tiệm đã xử lý xong yêu cầu này.</span>
                <button className="btn btn-sm" onClick={openNew}>Vẫn cần hỗ trợ? Tạo yêu cầu mới</button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
