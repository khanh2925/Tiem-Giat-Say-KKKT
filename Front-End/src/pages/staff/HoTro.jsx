import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import Icon from '../../components/common/Icon';
import { useAuth } from '../../context/AuthContext';
import { SUPPORT_STATUS } from '../../constants/status';
import { orderCode, dateTime } from '../../utils/format';

// Nhãn trạng thái có màu
function SupportChip({ status }) {
  const s = SUPPORT_STATUS[status] || { label: status, cls: 'chip-gray' };
  return <span className={'chip ' + s.cls}>{s.label}</span>;
}

// Màn hỗ trợ khách (nhân viên/quản lý): danh sách yêu cầu bên trái, chi tiết + trả lời bên phải
export default function HoTro() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [status, setStatus] = useState('');     // '' = tất cả
  const [keyword, setKeyword] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Tải lại mỗi khi đổi bộ lọc trạng thái
  useEffect(() => {
    setLoading(true);
    api.get('/api/support-requests' + (status ? '?status=' + status : ''))
      .then(data => { setRequests(data); setError(''); })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [status]);

  // Tìm theo mã yêu cầu, mã đơn, tên khách
  const kw = keyword.trim().toLowerCase();
  const shown = requests.filter(r => !kw ||
    [String(r.id), orderCode(r.orderId), r.customerName, r.title].some(t => t?.toLowerCase().includes(kw)));
  const selected = shown.find(r => r.id === selectedId) || shown[0];

  function pick(r) {
    setSelectedId(r.id);
    setDraft('');
  }

  // Gửi phản hồi kèm trạng thái mới (PROCESSING hoặc RESOLVED)
  async function respond(newStatus) {
    try {
      const updated = await api.put(`/api/support-requests/${selected.id}/respond`, {
        employeeId: user.id,
        response: draft.trim() || selected.response,
        status: newStatus
      });
      setRequests(requests.map(r => (r.id === updated.id ? updated : r)));
      setDraft('');
      setToast(newStatus === 'RESOLVED' ? 'Đã đánh dấu đã xử lý' : 'Đã gửi phản hồi cho khách');
    } catch (e) { setToast(e.message); }
    setTimeout(() => setToast(''), 2500);
  }

  const isOpen = selected && (selected.status === 'PENDING' || selected.status === 'PROCESSING');
  const canResolve = draft.trim() || selected?.response;

  return (
    <div className="page">
      <div className="page-head">
        <h1>Yêu cầu hỗ trợ</h1>
        <span className="spacer" />
        <label className="row" style={{ position: 'relative', width: 300, maxWidth: '100%' }}>
          <span className="sr">Tìm kiếm</span>
          <Icon name="search" size={16} style={{ position: 'absolute', left: 12, color: 'var(--muted)' }} />
          <input className="in" type="search" style={{ paddingLeft: 36 }} placeholder="Mã yêu cầu, mã đơn, tên khách" value={keyword} onChange={e => setKeyword(e.target.value)} />
        </label>
      </div>

      <div className="tabs">
        {['', ...Object.keys(SUPPORT_STATUS)].map(s => (
          <button key={s} className={'tab' + (status === s ? ' on' : '')} onClick={() => setStatus(s)}>
            {s ? SUPPORT_STATUS[s].label : 'Tất cả'}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        {/* Danh sách yêu cầu */}
        <section className="col" style={{ flex: '2 1 340px', minWidth: 0, gap: 10 }}>
          {loading && <div className="empty">Đang tải…</div>}
          {!loading && error && <div className="empty err">{error}</div>}
          {!loading && !error && shown.length === 0 && <div className="empty card">Không có yêu cầu nào.</div>}
          {!loading && shown.map(r => (
            <button key={r.id} onClick={() => pick(r)} aria-pressed={r.id === selected?.id} className="card col"
              style={{ gap: 6, padding: '12px 14px', textAlign: 'left', borderColor: r.id === selected?.id ? 'var(--accent)' : 'var(--rule)', background: r.id === selected?.id ? 'var(--accent-soft)' : 'var(--surface)' }}>
              <span className="row" style={{ justifyContent: 'space-between' }}>
                <span className="row mono xs muted" style={{ gap: 12 }}>
                  <span>YC-{String(r.id).padStart(3, '0')}</span>{r.orderId && <span>Đơn {orderCode(r.orderId)}</span>}
                </span>
                <SupportChip status={r.status} />
              </span>
              <strong className="b small">{r.title}</strong>
              <span className="row small ink2" style={{ justifyContent: 'space-between' }}>
                <span>{r.customerName}</span><span className="muted">{dateTime(r.createdAt)}</span>
              </span>
            </button>
          ))}
        </section>

        {/* Chi tiết yêu cầu đang chọn */}
        {selected && (
          <section className="card col" style={{ flex: '3 1 420px', minWidth: 0, padding: 20, gap: 14 }}>
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap' }}>
              <div className="col" style={{ gap: 4 }}>
                <span className="row mono small muted" style={{ gap: 14 }}>
                  <span>YC-{String(selected.id).padStart(3, '0')}</span>{selected.orderId && <span>Đơn {orderCode(selected.orderId)}</span>}
                </span>
                <h2 style={{ fontSize: 22 }}>{selected.title}</h2>
              </div>
              <SupportChip status={selected.status} />
            </div>

            <div className="row" style={{ gap: 10, padding: 10, borderRadius: 12, background: 'var(--paper-2)' }}>
              <span className="avatar" style={{ width: 44, height: 44, borderRadius: 12 }}><Icon name="user" size={20} /></span>
              <span className="col small" style={{ flex: 1, gap: 0 }}><strong className="b">{selected.customerName}</strong><span className="muted">{selected.customerPhone}</span></span>
              {selected.orderId && <Link to={'/quan-ly/don-hang/' + selected.orderId} className="small b">Mở đơn</Link>}
            </div>

            {/* Tin nhắn của khách và phản hồi của tiệm */}
            <div className="col" style={{ gap: 10 }}>
              <div className="col" style={{ gap: 4, padding: '10px 14px', borderRadius: 12, background: 'var(--paper-2)', alignSelf: 'flex-start', maxWidth: '90%' }}>
                <span className="xs"><b className="b">{selected.customerName}</b> <span className="muted">{dateTime(selected.createdAt)}</span></span>
                <span className="small">{selected.content}</span>
              </div>
              {selected.response && (
                <div className="col" style={{ gap: 4, padding: '10px 14px', borderRadius: 12, background: 'var(--accent)', color: '#fff', alignSelf: 'flex-end', maxWidth: '90%' }}>
                  <span className="xs"><b className="b">{selected.handledByName || 'Tiệm'}</b> {selected.resolvedAt && <span style={{ opacity: 0.75 }}>{dateTime(selected.resolvedAt)}</span>}</span>
                  <span className="small">{selected.response}</span>
                </div>
              )}
            </div>

            {/* Ô trả lời: chỉ hiện khi yêu cầu chưa xử lý xong */}
            {isOpen ? (
              <div className="col">
                <label><span className="lbl">Phản hồi khách</span>
                  <textarea className="in" rows={3} value={draft} onChange={e => setDraft(e.target.value)}
                    placeholder={selected.response ? 'Viết thêm phản hồi (sẽ thay phản hồi cũ)' : 'Nhập nội dung trả lời khách'} /></label>
                <div className="row" style={{ flexWrap: 'wrap' }}>
                  <button className="btn btn-primary" disabled={!draft.trim()} onClick={() => respond('PROCESSING')}><Icon name="send" size={16} />Gửi phản hồi</button>
                  <button className="btn" disabled={!canResolve} onClick={() => respond('RESOLVED')}><Icon name="check" size={16} />Đánh dấu đã xử lý</button>
                  {!canResolve && <span className="xs muted">Trả lời khách trước rồi mới đóng được</span>}
                </div>
              </div>
            ) : (
              <p className="small" style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--ok-bg)', color: 'var(--ok-ink)' }}>Yêu cầu đã xử lý xong.</p>
            )}
          </section>
        )}
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
