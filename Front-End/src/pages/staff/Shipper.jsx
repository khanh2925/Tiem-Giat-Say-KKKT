import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import { DELIVERY_STATUS } from '../../constants/status';
import { orderCode, vnd, date, dateTime, initials } from '../../utils/format';
import './NhanVienMobile.css';

const TABS = [
  { key: 'PICKUP', label: 'Lấy hàng' },
  { key: 'RETURN', label: 'Giao hàng' },
  { key: 'HISTORY', label: 'Lịch sử' }
];
const FAIL_REASONS = ['Không gặp khách', 'Khách hẹn lại', 'Sai địa chỉ', 'Không liên lạc được'];

// Việc còn phải làm = chưa xong và chưa thất bại
const isActive = (t) => t.deliveryStatus === 'ASSIGNED' || t.deliveryStatus === 'DELIVERING';

export default function Shipper() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [history, setHistory] = useState([]);
  const [tab, setTab] = useState('PICKUP');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);   // bảng xác nhận: { task, kind: pickup|deliver|fail, ... }
  const [toast, setToast] = useState(null);

  // Tải việc đang có và lịch sử của shipper đang đăng nhập (staffId = id tài khoản)
  function load() {
    Promise.all([
      api.get(`/api/delivery-assignments/my-tasks?staffId=${user.id}`),
      api.get(`/api/delivery-assignments/history?staffId=${user.id}`)
    ])
      .then(([mine, done]) => { setTasks(mine.filter(isActive)); setHistory(done.filter((t) => !isActive(t))); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }
  useEffect(load, [user.id]);

  // Tự tắt thông báo
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  // Gọi 1 thao tác trên lượt giao nhận rồi tải lại
  async function act(task, action, body) {
    try {
      const res = await api.put(`/api/delivery-assignments/${task.id}/${action}?staffId=${user.id}`, body);
      setToast(res.message || 'Đã cập nhật');
      setForm(null);
      load();
    } catch (e) {
      setToast(e.message);
    }
  }

  // Gửi bảng xác nhận theo loại
  function submitForm() {
    const { task, kind, bagCount, paid, reason, note } = form;
    if (kind === 'pickup') act(task, 'pickup-success', { bagCount: Number(bagCount) || null, note });
    if (kind === 'deliver') act(task, 'deliver-success', { isPaymentConfirmed: paid, note });
    if (kind === 'fail') act(task, 'failed', { reason, note });
  }

  const list = tab === 'HISTORY' ? history : tasks.filter((t) => t.assignmentType === tab);
  const countOf = (key) => (key === 'HISTORY' ? history.length : tasks.filter((t) => t.assignmentType === key).length);
  const today = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' });
  const FORM_TITLE = { pickup: 'Xác nhận đã lấy đồ', deliver: 'Xác nhận đã giao đồ', fail: 'Báo không lấy/giao được' };

  return (
    <>
      <header className="m-panel">
        <div className="row">
          <div className="col" style={{ gap: 0, flex: 1 }}>
            <span className="sub">Shipper · {today}</span>
            <h1>Chào {user.name}</h1>
          </div>
          <span className="m-avatar">{initials(user.name)}</span>
        </div>
        <div className="m-seg" role="tablist">
          {TABS.map((t) => (
            <button key={t.key} role="tab" aria-selected={tab === t.key} className={tab === t.key ? 'on' : ''} onClick={() => setTab(t.key)}>
              {t.label}<span className="n">{countOf(t.key)}</span>
            </button>
          ))}
        </div>
      </header>

      <div className="m-list">
        {loading && <p className="empty">Đang tải việc…</p>}
        {error && <p className="err">{error}</p>}
        {!loading && !error && list.length === 0 && (
          <div className="empty col" style={{ alignItems: 'center' }}>
            <Icon name="truck" size={28} />
            <span>Hết việc ở mục này rồi.</span>
            <button className="btn btn-sm" onClick={load}>Làm mới</button>
          </div>
        )}

        {list.map((t) => {
          const st = DELIVERY_STATUS[t.deliveryStatus] || { label: t.deliveryStatus, cls: 'chip-gray' };
          const phone = t.receiverPhone || t.customerPhone;
          const isPickup = t.assignmentType === 'PICKUP';
          return (
            <article key={t.id} className="m-card">
              <div className="row">
                <span className="mono xs muted">{orderCode(t.orderId)} · {isPickup ? 'Lấy đồ' : 'Giao đồ'}</span>
                <span className="spacer" />
                <span className={'chip ' + st.cls}>{st.label}</span>
              </div>
              <div className="col" style={{ gap: 2 }}>
                <strong style={{ fontSize: 16 }}>{t.receiverName || t.customerName} <a href={`tel:${phone}`} className="ink2" style={{ fontWeight: 500 }}>· {phone}</a></strong>
                <span className="small ink2 row" style={{ alignItems: 'flex-start', gap: 6 }}><Icon name="map" size={16} />{t.receiverAddress || 'Chưa có địa chỉ'}</span>
              </div>
              <div className="row small ink2">
                <Icon name="clock" size={16} />
                {tab === 'HISTORY' ? (t.deliveredAt ? dateTime(t.deliveredAt) : date(t.expectedDeliveryDate)) : `${t.sessionName ? 'Ca ' + t.sessionName.toLowerCase() + ' · ' : ''}${date(t.expectedDeliveryDate)}`}
                <span className="spacer" />
                {!isPickup && t.totalPrice != null && <span>Tiền đơn <strong>{vnd(t.totalPrice)}</strong></span>}
              </div>

              {/* Nút thao tác chỉ hiện với việc chưa xong */}
              {isActive(t) && (
                <div className="m-actions">
                  <a className="btn m-icon" href={`tel:${phone}`} aria-label="Gọi khách"><Icon name="phone" size={18} /></a>
                  {t.deliveryStatus === 'ASSIGNED' ? (
                    <button className="btn btn-primary" onClick={() => act(t, 'start')}>Bắt đầu đi</button>
                  ) : (
                    <>
                      <button className="btn" style={{ color: 'var(--bad-ink)' }} onClick={() => setForm({ task: t, kind: 'fail', reason: FAIL_REASONS[0], note: '' })}>Không gặp</button>
                      <button className="btn btn-primary" onClick={() => setForm({ task: t, kind: isPickup ? 'pickup' : 'deliver', bagCount: 1, paid: false, note: '' })}>
                        {isPickup ? 'Lấy thành công' : 'Giao thành công'}
                      </button>
                    </>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Bảng xác nhận lấy / giao / thất bại */}
      {form && (
        <div className="m-sheet-back" onClick={() => setForm(null)}>
          <div className="m-sheet" role="dialog" aria-label={FORM_TITLE[form.kind]} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 18 }}>{FORM_TITLE[form.kind]}</h2>
            <span className="small muted">{orderCode(form.task.orderId)} · {form.task.receiverName || form.task.customerName}</span>

            {form.kind === 'pickup' && (
              <label className="row">
                <span className="small" style={{ flex: 1 }}>Số túi đồ đã nhận</span>
                <input className="in" style={{ width: 100, height: 44 }} type="number" min="1" inputMode="numeric" value={form.bagCount} onChange={(e) => setForm({ ...form, bagCount: e.target.value })} />
              </label>
            )}
            {form.kind === 'deliver' && (
              <label className="row" style={{ minHeight: 44 }}>
                <input type="checkbox" style={{ width: 22, height: 22 }} checked={form.paid} onChange={(e) => setForm({ ...form, paid: e.target.checked })} />
                <span className="small">Khách đã chuyển khoản đủ {vnd(form.task.totalPrice)}</span>
              </label>
            )}
            {form.kind === 'fail' && (
              <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
                {FAIL_REASONS.map((r) => (
                  <button key={r} className={'m-pill' + (form.reason === r ? ' on' : '')} style={{ height: 44 }} onClick={() => setForm({ ...form, reason: r })}>{r}</button>
                ))}
              </div>
            )}

            <textarea className="in" rows={2} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Ghi chú (không bắt buộc)" />
            <div className="m-actions">
              <button className="btn" onClick={() => setForm(null)}>Hủy</button>
              <button className={'btn ' + (form.kind === 'fail' ? 'btn-danger' : 'btn-primary')} onClick={submitForm}>Xác nhận</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </>
  );
}
