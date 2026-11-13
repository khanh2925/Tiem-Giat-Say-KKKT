import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import Icon from '../../components/common/Icon';
import { PageHeader, Tabs, SearchBox, Loading, Empty, ErrorBox, useToast } from '../../components/common/ui';
import { useAuth, useBase } from '../../context/AuthContext';
import { SUPPORT_STATUS } from '../../constants/status';
import { orderCode, dateTime } from '../../utils/format';
import './HoTro.css';

const STATUS_TABS = [{ key: '', label: 'Tất cả' }, ...Object.entries(SUPPORT_STATUS).map(([key, s]) => ({ key, label: s.label }))];
const reqCode = (id) => 'YC-' + String(id).padStart(3, '0');

// Nhãn trạng thái có màu
function SupportChip({ status }) {
  const s = SUPPORT_STATUS[status] || { label: status, cls: 'chip-gray' };
  return <span className={'chip ' + s.cls}>{s.label}</span>;
}

// Màn hỗ trợ khách (nhân viên/quản lý): danh sách yêu cầu bên trái, chi tiết + trả lời bên phải
export default function HoTro() {
  const base = useBase();   // '/admin' hoặc '/employee'
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [status, setStatus] = useState('');     // '' = tất cả
  const [keyword, setKeyword] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, showToast] = useToast();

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
      showToast(newStatus === 'RESOLVED' ? 'Đã đánh dấu đã xử lý' : 'Đã gửi phản hồi cho khách');
    } catch (e) { showToast(e.message, true); }
  }

  const isOpen = selected && (selected.status === 'PENDING' || selected.status === 'PROCESSING');
  const canResolve = draft.trim() || selected?.response;

  return (
    <div className="page">
      <PageHeader title="Hỗ trợ" sub="Trả lời câu hỏi và khiếu nại của khách" />

      <div className="toolbar">
        <Tabs items={STATUS_TABS} value={status} onChange={setStatus} />
        <span className="spacer" />
        <SearchBox value={keyword} onChange={setKeyword} placeholder="Mã yêu cầu, mã đơn, tên khách" />
      </div>

      <div className="ht-layout">
        {/* Danh sách yêu cầu */}
        <section className="col ht-list">
          {loading && <Loading />}
          {!loading && <ErrorBox text={error} />}
          {!loading && !error && shown.length === 0 && <Empty text="Không có yêu cầu nào." />}
          {!loading && shown.map(r => (
            <button key={r.id} onClick={() => pick(r)} aria-pressed={r.id === selected?.id} className="card col ht-item">
              <span className="row ht-between">
                <span className="row mono xs muted ht-codes">
                  <span>{reqCode(r.id)}</span>{r.orderId && <span>Đơn {orderCode(r.orderId)}</span>}
                </span>
                <SupportChip status={r.status} />
              </span>
              <strong className="b small">{r.title}</strong>
              <span className="row small ink2 ht-between">
                <span>{r.customerName}</span><span className="muted">{dateTime(r.createdAt)}</span>
              </span>
            </button>
          ))}
        </section>

        {/* Chi tiết yêu cầu đang chọn */}
        {selected && (
          <section className="card col ht-detail">
            <div className="row ht-detail-head">
              <div className="col" style={{ gap: 4 }}>
                <span className="row mono small muted ht-codes">
                  <span>{reqCode(selected.id)}</span>{selected.orderId && <span>Đơn {orderCode(selected.orderId)}</span>}
                </span>
                <h2>{selected.title}</h2>
              </div>
              <SupportChip status={selected.status} />
            </div>

            <div className="row ht-customer">
              <span className="avatar ht-icon"><Icon name="user" size={20} /></span>
              <span className="small spacer"><strong className="b">{selected.customerName}</strong><br /><span className="muted">{selected.customerPhone}</span></span>
              {selected.orderId && <Link to={base + '/don-hang/' + selected.orderId} className="small b">Mở đơn</Link>}
            </div>

            {/* Tin nhắn của khách và phản hồi của tiệm */}
            <div className="col" style={{ gap: 10 }}>
              <div className="col ht-msg them">
                <span className="xs"><b className="b">{selected.customerName}</b> <span className="muted">{dateTime(selected.createdAt)}</span></span>
                <span className="small">{selected.content}</span>
              </div>
              {selected.response && (
                <div className="col ht-msg us">
                  <span className="xs"><b className="b">{selected.handledByName || 'Tiệm'}</b> {selected.resolvedAt && <span className="ht-time">{dateTime(selected.resolvedAt)}</span>}</span>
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
                <div className="toolbar">
                  <button className="btn btn-primary" disabled={!draft.trim()} onClick={() => respond('PROCESSING')}><Icon name="send" size={16} />Gửi phản hồi</button>
                  <button className="btn" disabled={!canResolve} onClick={() => respond('RESOLVED')}><Icon name="check" size={16} />Đánh dấu đã xử lý</button>
                  {!canResolve && <span className="xs muted">Trả lời khách trước rồi mới đóng được</span>}
                </div>
              </div>
            ) : (
              <p className="small ht-done">Yêu cầu đã xử lý xong.</p>
            )}
          </section>
        )}
      </div>

      {toast}
    </div>
  );
}
