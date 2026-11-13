import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import { Tabs, Loading, Empty, ErrorBox, useToast } from '../../components/common/ui';
import { DELIVERY_STATUS } from '../../constants/status';
import { orderCode, vnd, date, dateTime, initials } from '../../utils/format';
import './NhanVienMobile.css';

const TABS = [
  { key: 'PICKUP', label: 'Lấy hàng' },
  { key: 'RETURN', label: 'Giao hàng' },
  { key: 'HISTORY', label: 'Lịch sử' }
];
const FAIL_REASONS = ['Không gặp khách', 'Khách hẹn lại', 'Sai địa chỉ', 'Không liên lạc được'];
const FORM_TITLE = { pickup: 'Xác nhận đã lấy đồ', deliver: 'Xác nhận đã giao đồ', fail: 'Báo không lấy/giao được' };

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
  const [toast, showToast] = useToast();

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

  // Gọi 1 thao tác trên lượt giao nhận rồi tải lại
  async function act(task, action, body) {
    try {
      const res = await api.put(`/api/delivery-assignments/${task.id}/${action}?staffId=${user.id}`, body);
      showToast(res.message || 'Đã cập nhật');
      setForm(null);
      load();
    } catch (e) {
      showToast(e.message, true);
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
  const tabItems = TABS.map((t) => ({ ...t, count: t.key === 'HISTORY' ? history.length : tasks.filter((x) => x.assignmentType === t.key).length }));
  const today = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' });

  return (
    <>
      <header className="m-panel">
        <div className="m-head">
          <div className="m-head-text">
            <span className="sub">Shipper · {today}</span>
            <h1>Chào {user.name}</h1>
          </div>
          <span className="m-avatar">{initials(user.name)}</span>
        </div>
        <Tabs items={tabItems} value={tab} onChange={setTab} />
      </header>

      <div className="m-list">
        {loading && <Loading />}
        <ErrorBox text={error} />
        {!loading && !error && list.length === 0 && (
          <>
            <Empty text="Hết việc ở mục này rồi." />
            <button className="btn btn-sm m-empty-act" onClick={load}>Làm mới</button>
          </>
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
              <div className="m-card-title">
                <strong>{t.receiverName || t.customerName} <a href={`tel:${phone}`} className="ink2 b">· {phone}</a></strong>
                <span className="small ink2 row"><Icon name="map" size={16} />{t.receiverAddress || 'Chưa có địa chỉ'}</span>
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
                      <button className="btn btn-danger" onClick={() => setForm({ task: t, kind: 'fail', reason: FAIL_REASONS[0], note: '' })}>Không gặp</button>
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
            <h2>{FORM_TITLE[form.kind]}</h2>
            <span className="small muted">{orderCode(form.task.orderId)} · {form.task.receiverName || form.task.customerName}</span>

            {form.kind === 'pickup' && (
              <label className="m-field">
                <span>Số túi đồ đã nhận</span>
                <input className="in" type="number" min="1" inputMode="numeric" value={form.bagCount} onChange={(e) => setForm({ ...form, bagCount: e.target.value })} />
              </label>
            )}
            {form.kind === 'deliver' && (
              <label className="m-field">
                <input type="checkbox" checked={form.paid} onChange={(e) => setForm({ ...form, paid: e.target.checked })} />
                <span>Khách đã chuyển khoản đủ {vnd(form.task.totalPrice)}</span>
              </label>
            )}
            {form.kind === 'fail' && (
              <div className="m-pills">
                {FAIL_REASONS.map((r) => (
                  <button key={r} className={'m-pill' + (form.reason === r ? ' on' : '')} onClick={() => setForm({ ...form, reason: r })}>{r}</button>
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

      {toast}
    </>
  );
}
