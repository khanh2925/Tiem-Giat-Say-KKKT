import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import { PageHeader, Tabs, Modal, Loading, Empty, ErrorBox, useToast } from '../../components/common/ui';
import { DELIVERY_STATUS } from '../../constants/status';
import { orderCode, vnd, date, dateTime } from '../../utils/format';
import './NhanVien.css';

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
  const [form, setForm] = useState(null);   // hộp xác nhận: { task, kind: pickup|deliver|fail, ... }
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
      load(); // lượt có thể đã đổi (đơn bị hủy, đã có người làm) -> tải lại cho đúng
    }
  }

  // Gửi hộp xác nhận theo loại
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
    <div className="page kd-page">
      <PageHeader title="Việc giao nhận" sub={`${today} · ${tasks.length} việc chưa xong`} />

      <Tabs items={tabItems} value={tab} onChange={setTab} />

      {loading && <Loading />}
      <ErrorBox text={error} />
      {!loading && !error && list.length === 0 && (
        <div className="card">
          <Empty text="Hết việc ở mục này rồi.">
            <button type="button" className="btn btn-sm" onClick={load}>Làm mới</button>
          </Empty>
        </div>
      )}

      {/* Lưới thẻ việc */}
      <div className="kd-grid">
        {list.map((t) => {
          const st = DELIVERY_STATUS[t.deliveryStatus] || { label: t.deliveryStatus, cls: 'chip-gray' };
          const phone = t.receiverPhone || t.customerPhone;
          const isPickup = t.assignmentType === 'PICKUP';
          return (
            <article key={t.id} className="card card-pad kd-card">
              <div className="row">
                <span className="small"><span className="code">{orderCode(t.orderId)}</span> · {isPickup ? 'Lấy đồ' : 'Giao đồ'}</span>
                <span className="spacer" />
                <span className={'chip ' + st.cls}>{st.label}</span>
              </div>
              <div>
                <div className="kd-name">{t.receiverName || t.customerName}</div>
                <a href={`tel:${phone}`} className="small b">{phone}</a>
              </div>
              <div className="kd-line small ink2"><Icon name="map" size={16} /><span>{t.receiverAddress || 'Chưa có địa chỉ'}</span></div>
              <div className="kd-line small ink2">
                <Icon name="clock" size={16} />
                <span>{tab === 'HISTORY' ? (t.deliveredAt ? dateTime(t.deliveredAt) : date(t.expectedDeliveryDate)) : `${t.sessionName ? 'Ca ' + t.sessionName.toLowerCase() + ' · ' : ''}${date(t.expectedDeliveryDate)}`}</span>
                <span className="spacer" />
                {!isPickup && t.totalPrice != null && <span>Tiền đơn <strong>{vnd(t.totalPrice)}</strong></span>}
              </div>

              {/* Nút thao tác chỉ hiện với việc chưa xong */}
              {isActive(t) && (
                <div className="kd-actions">
                  <a className="btn kd-icon" href={`tel:${phone}`} aria-label="Gọi khách"><Icon name="phone" size={18} /></a>
                  {t.deliveryStatus === 'ASSIGNED' ? (
                    <button type="button" className="btn btn-primary" onClick={() => act(t, 'start')}>Bắt đầu đi</button>
                  ) : (
                    <>
                      <button type="button" className="btn btn-danger" onClick={() => setForm({ task: t, kind: 'fail', reason: FAIL_REASONS[0], note: '' })}>Không gặp</button>
                      <button type="button" className="btn btn-primary" onClick={() => setForm({ task: t, kind: isPickup ? 'pickup' : 'deliver', bagCount: 1, paid: false, note: '' })}>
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

      {/* Hộp xác nhận lấy / giao / thất bại */}
      {form && (
        <Modal title={FORM_TITLE[form.kind]} onClose={() => setForm(null)}
          footer={<>
            <button type="button" className="btn" onClick={() => setForm(null)}>Hủy</button>
            <button type="button" className={'btn ' + (form.kind === 'fail' ? 'btn-danger' : 'btn-primary')} onClick={submitForm}>Xác nhận</button>
          </>}>
          <span className="small muted">{orderCode(form.task.orderId)} · {form.task.receiverName || form.task.customerName}</span>

          {form.kind === 'pickup' && (
            <label className="field">
              <span className="lbl">Số túi đồ đã nhận</span>
              <input className="in kd-num" type="number" min="1" inputMode="numeric" value={form.bagCount} onChange={(e) => setForm({ ...form, bagCount: e.target.value })} />
            </label>
          )}
          {form.kind === 'deliver' && (
            <label className="check">
              <input type="checkbox" checked={form.paid} onChange={(e) => setForm({ ...form, paid: e.target.checked })} />
              Khách đã chuyển khoản đủ {vnd(form.task.totalPrice)}
            </label>
          )}
          {form.kind === 'fail' && (
            <div className="kd-pills">
              {FAIL_REASONS.map((r) => (
                <button type="button" key={r} className={'kd-pill' + (form.reason === r ? ' on' : '')} onClick={() => setForm({ ...form, reason: r })}>{r}</button>
              ))}
            </div>
          )}

          <textarea className="in" rows={2} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Ghi chú (không bắt buộc)" />
        </Modal>
      )}

      {toast}
    </div>
  );
}
