import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import { PageHeader, Modal, Loading, Empty, ErrorBox } from '../../components/common/ui';
import { SUPPORT_STATUS, ORDER_STATUS } from '../../constants/status';
import { orderCode, dateTime } from '../../utils/format';
import { BackButton } from './KhachChung';

// Chủ đề chọn nhanh, dùng làm tiêu đề yêu cầu
const TOPICS = ['Hỏi tiến độ', 'Đổi lịch giao', 'Chất lượng giặt', 'Thanh toán', 'Khác'];
const EMPTY_FORM = { orderId: '', title: '', content: '' };
const statusOf = (s) => SUPPORT_STATUS[s] || { customerLabel: s, cls: 'chip-gray' };

export default function KhachHoTro() {
  const { user } = useAuth();
  const [requests, setRequests] = useState(null);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [selId, setSelId] = useState(null); // null = điện thoại đang xem danh sách
  const [form, setForm] = useState(null);   // null = hộp tạo yêu cầu đang đóng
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

  if (error) return <ErrorBox text={error} />;
  if (!requests) return <Loading />;

  const current = requests.find(r => r.id === selId) || requests[0];
  const set = (k, v) => { setForm({ ...form, [k]: v }); setFormErr(''); };
  const openNew = () => { setForm(EMPTY_FORM); setFormErr(''); };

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
      setForm(null);
      setSelId(created.id);
    } catch (e) { setFormErr(e.message); }
    setSending(false);
  };

  return (
    <div className="kh-page">
      <PageHeader title="Hỗ trợ" sub="Tiệm trả lời trong 30 phút giờ làm việc (8–21h).">
        <button className="btn btn-primary" onClick={openNew}><Icon name="plus" size={16} />Tạo yêu cầu</button>
      </PageHeader>

      <div className={'kh-split' + (selId ? ' has-detail' : '')}>
        <aside className="card kh-list">
          <h2 className="kh-group">Yêu cầu của tôi · {requests.length}</h2>
          {requests.length === 0 && <Empty text="Bạn chưa gửi yêu cầu nào." />}
          {requests.map(r => (
            <button key={r.id} className={'kh-item' + (r.id === current?.id ? ' on' : '')} onClick={() => setSelId(r.id)}>
              <span className="row">
                <span className="code">YC-{r.id}{r.orderId ? ' · ' + orderCode(r.orderId) : ''}</span>
                <span className="spacer" /><span className={'chip ' + statusOf(r.status).cls}>{statusOf(r.status).customerLabel}</span>
              </span>
              <strong>{r.title}</strong>
              <span className="xs muted">{dateTime(r.createdAt)}</span>
            </button>
          ))}
        </aside>

        <section className="kh-detail">
          <BackButton label="Danh sách yêu cầu" onClick={() => setSelId(null)} />
          {!current && <div className="card"><Empty text='Chưa có yêu cầu nào. Bấm "Tạo yêu cầu" nếu bạn cần tiệm giúp.' /></div>}

          {/* Chi tiết yêu cầu + phản hồi của tiệm */}
          {current && (
            <div className="card kh-card">
              <div className="kh-top">
                <span className="kh-id">YC-{current.id}</span>
                <span className={'chip ' + statusOf(current.status).cls}>{statusOf(current.status).customerLabel}</span>
                <span className="small muted">Gửi {dateTime(current.createdAt)}</span>
                <span className="spacer" />
                {current.orderId && <Link to="/don-cua-toi" className="btn btn-sm">Xem đơn {orderCode(current.orderId)}</Link>}
              </div>
              <h2 className="section-title">{current.title}</h2>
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
                <>
                  <p className="kh-note ok"><Icon name="check" size={16} />Tiệm đã xử lý xong yêu cầu này.</p>
                  <div><button className="btn btn-sm" onClick={openNew}>Vẫn cần hỗ trợ? Tạo yêu cầu mới</button></div>
                </>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Hộp tạo yêu cầu */}
      {form && (
        <Modal title="Tạo yêu cầu hỗ trợ" onClose={() => setForm(null)} footer={<>
          <button className="btn" onClick={() => setForm(null)}>Hủy</button>
          <button className="btn btn-primary" onClick={send} disabled={sending}>{sending ? 'Đang gửi…' : 'Gửi yêu cầu'}</button>
        </>}>
          <p className="small muted">Chọn đơn liên quan và chủ đề để tiệm chuyển đúng người xử lý.</p>
          <label>
            <span className="lbl">Đơn liên quan</span>
            <select className="in" value={form.orderId} onChange={e => set('orderId', e.target.value)}>
              <option value="">Không liên quan đơn nào</option>
              {orders.map(o => <option key={o.id} value={o.id}>{orderCode(o.id)} · {ORDER_STATUS[o.status]?.label || o.status}</option>)}
            </select>
          </label>
          <div>
            <span className="lbl">Chủ đề *</span>
            <div className="kh-picks">
              {TOPICS.map(t => <button key={t} className={'kh-pick' + (form.title === t ? ' on' : '')} aria-pressed={form.title === t} onClick={() => set('title', t)}>{t}</button>)}
            </div>
          </div>
          <label>
            <span className="lbl">Nội dung *</span>
            <textarea className="in" value={form.content} onChange={e => set('content', e.target.value)} placeholder="Mô tả vấn đề, tiệm sẽ trả lời trong 30 phút giờ làm việc" />
          </label>
          <ErrorBox text={formErr} />
        </Modal>
      )}
    </div>
  );
}
