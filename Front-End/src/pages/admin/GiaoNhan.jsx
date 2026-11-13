import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { DELIVERY_STATUS } from '../../constants/status';
import { orderCode, date, initials, vnd } from '../../utils/format';

const TODAY = new Date().toLocaleDateString('sv-SE'); // "2026-11-13" theo giờ máy
const TABS = [['trips', 'Lượt giao nhận'], ['areas', 'Khu vực & phí'], ['slots', 'Buổi giao']];
const TYPES = [['ALL', 'Tất cả'], ['PICKUP', 'Lấy đồ từ khách (PICKUP)'], ['RETURN', 'Giao đồ sạch cho khách (RETURN)']];

// Màn điều phối giao nhận (chỉ quản lý): phân công shipper, khu vực + phí, buổi giao
export default function GiaoNhan() {
  const [tab, setTab] = useState('trips');
  const [tasks, setTasks] = useState([]);       // các lượt đã phân công
  const [orders, setOrders] = useState([]);
  const [shippers, setShippers] = useState([]);
  const [areas, setAreas] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState('ALL');
  const [day, setDay] = useState('');           // '' = mọi ngày
  const [toast, setToast] = useState('');

  // Tải hết dữ liệu cần cho cả 3 tab
  function load() {
    Promise.all([
      api.get('/api/delivery-assignments/my-tasks'), // không truyền staffId = lấy tất cả lượt
      api.get('/api/orders'),
      api.get('/api/employees'),
      api.get('/api/delivery-areas'),
      api.get('/api/delivery-sessions')
    ]).then(([t, o, e, a, s]) => {
      setTasks(t); setOrders(o); setAreas(a); setSessions(s);
      setShippers(e.filter(x => x.roleName === 'SHIPPER' && x.active));
    }).catch(err => flash(err.message))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  function flash(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  }

  if (loading) return <div className="page"><div className="empty">Đang tải…</div></div>;

  return (
    <div className="page">
      <div className="page-head">
        <h1>Giao nhận</h1>
        <span className="spacer" />
        <div className="tabs" role="tablist" style={{ background: 'var(--paper-2)', padding: 4, borderRadius: 999 }}>
          {TABS.map(([key, label]) => (
            <button key={key} role="tab" aria-selected={tab === key} className={'tab' + (tab === key ? ' on' : '')} onClick={() => setTab(key)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'trips' && <Trips {...{ tasks, orders, shippers, sessions, type, setType, day, setDay, load, flash }} />}
      {tab === 'areas' && <Areas areas={areas} load={load} flash={flash} />}
      {tab === 'slots' && <Slots sessions={sessions} tasks={tasks} load={load} flash={flash} />}

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

/* ---------- Tab 1: lượt giao nhận ---------- */
function Trips({ tasks, orders, shippers, sessions, type, setType, day, setDay, load, flash }) {
  const [pickSession, setPickSession] = useState({}); // buổi đã chọn cho từng việc chưa phân công

  // Đơn đã có lượt (chưa thất bại) cho loại này thì không cần phân công nữa
  const hasTask = (orderId, kind) => tasks.some(t => t.orderId === orderId && t.assignmentType === kind && t.deliveryStatus !== 'FAILED');

  // Việc chưa phân công: đơn hẹn lấy tại nhà đang chờ, hoặc đơn giặt xong cần giao về
  const needs = [
    ...orders.filter(o => o.isPickup && o.status === 'PENDING' && !hasTask(o.id, 'PICKUP')).map(o => ({ order: o, kind: 'PICKUP' })),
    ...orders.filter(o => o.deliveryAreaName && o.status === 'READY_FOR_PICKUP' && !hasTask(o.id, 'RETURN')).map(o => ({ order: o, kind: 'RETURN' }))
  ];

  const inDay = tasks.filter(t => !day || t.expectedDeliveryDate === day);
  const byType = (list, key) => list.filter(x => key === 'ALL' || (x.assignmentType || x.kind) === key);
  const shownTasks = byType(inDay, type);
  const shownNeeds = byType(needs, type);

  // Số lượt đang giữ của mỗi shipper (chưa xong) để gợi ý ai rảnh nhất
  const loadOf = (id) => tasks.filter(t => t.shipperId === id && (t.deliveryStatus === 'ASSIGNED' || t.deliveryStatus === 'DELIVERING')).length;
  const bestId = [...shippers].sort((a, b) => loadOf(a.id) - loadOf(b.id))[0]?.id;
  const activeSessions = sessions.filter(s => s.isActive);

  async function assign(need, shipperId) {
    const key = need.kind + need.order.id;
    try {
      await api.post('/api/delivery-assignments', {
        orderId: need.order.id,
        assignmentType: need.kind,
        deliveryStaffId: shipperId,
        deliverySessionId: Number(pickSession[key] || activeSessions[0]?.id),
        expectedDeliveryDate: day || TODAY
      });
      flash('Đã phân công ' + orderCode(need.order.id));
      load();
    } catch (e) { flash(e.message); }
  }

  const stats = [
    { label: 'Lượt lấy', value: inDay.filter(t => t.assignmentType === 'PICKUP').length, style: { background: 'var(--surface)' } },
    { label: 'Lượt giao', value: inDay.filter(t => t.assignmentType === 'RETURN').length, style: { background: 'var(--grad-brand)', color: '#fff' } },
    { label: 'Chưa phân công', value: needs.length, style: { background: 'var(--sun)', color: 'var(--accent-2)' } },
    { label: 'Giao không thành', value: inDay.filter(t => t.deliveryStatus === 'FAILED').length, style: { background: 'var(--bad-bg)', color: 'var(--bad-ink)' } }
  ];

  return (
    <>
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
        {stats.map(s => (
          <div key={s.label} className="card row" style={{ ...s.style, padding: '12px 16px', justifyContent: 'space-between' }}>
            <span className="small b">{s.label}</span>
            <strong style={{ fontSize: 26, fontWeight: 600, lineHeight: 1 }}>{s.value}</strong>
          </div>
        ))}
      </section>

      {/* Lọc loại lượt + ngày */}
      <div className="row" style={{ flexWrap: 'wrap' }}>
        {TYPES.map(([key, label]) => (
          <button key={key} className={'tab' + (type === key ? ' on' : '')} style={{ border: '1px solid ' + (type === key ? 'var(--accent)' : 'var(--rule-2)') }} onClick={() => setType(key)}>
            {label}<span className="xs b">{byType(inDay, key).length + byType(needs, key).length}</span>
          </button>
        ))}
        <span className="spacer" />
        <label className="small muted" htmlFor="day">Ngày</label>
        <input id="day" className="in" type="date" value={day} onChange={e => setDay(e.target.value)} style={{ width: 160, height: 36 }} />
        {day && <button className="btn btn-quiet btn-sm" onClick={() => setDay('')}>Mọi ngày</button>}
      </div>

      {/* Việc chưa phân công */}
      <section className="card card-pad col" style={{ background: '#FFFBF2' }}>
        <div className="row">
          <span className="avatar" style={{ background: 'var(--warn-bg)', color: 'var(--warn-ink)' }}>!</span>
          <div>
            <strong>Chưa phân công</strong>
            <p className="xs muted">{shownNeeds.length} lượt cần chọn shipper. Ngôi sao = ship đang giữ ít lượt nhất. Ngày hẹn: {date(day || TODAY)}.</p>
          </div>
        </div>
        {shownNeeds.length === 0 ? <p className="small muted">Không còn lượt nào chờ phân công.</p> : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
            {shownNeeds.map(need => {
              const key = need.kind + need.order.id;
              const o = need.order;
              return (
                <article key={key} style={cardStyle(need.kind)}>
                  <div className="row">
                    <KindChip kind={need.kind} />
                    <span className="mono xs muted">{orderCode(o.id)}</span>
                  </div>
                  <strong className="small">{o.receiverName || o.customerName}</strong>
                  <span className="xs muted">{[o.receiverStreet, o.deliveryAreaName].filter(Boolean).join(', ') || 'Chưa có địa chỉ'}</span>
                  <select className="in" style={{ height: 32, fontSize: 13 }} aria-label="Buổi" value={pickSession[key] || activeSessions[0]?.id || ''}
                    onChange={e => setPickSession({ ...pickSession, [key]: e.target.value })}>
                    {activeSessions.map(s => <option key={s.id} value={s.id}>{s.name} ({s.startTime?.slice(0, 5)}–{s.endTime?.slice(0, 5)})</option>)}
                  </select>
                  <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
                    {shippers.length === 0 && <span className="xs err">Chưa có nhân viên SHIPPER.</span>}
                    {shippers.map(sp => (
                      <button key={sp.id} className={'btn btn-sm' + (sp.id === bestId ? ' btn-primary' : '')} style={{ height: 28, fontSize: 12 }}
                        onClick={() => assign(need, sp.id)}>
                        {sp.id === bestId ? '★ ' : ''}{sp.name.split(' ').pop()} · {loadOf(sp.id)} lượt
                      </button>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Bảng điều phối: hàng = shipper, cột = buổi */}
      <section className="card tbl-wrap">
        <div style={{ ...gridStyle(sessions.length), background: 'var(--paper-2)', borderBottom: '1px solid var(--rule)' }}>
          <div className="xs muted" style={{ padding: '12px 16px' }}>Shipper</div>
          {sessions.map(s => (
            <div key={s.id} className="row" style={{ padding: '12px 14px', borderLeft: '1px solid var(--rule)', alignItems: 'baseline' }}>
              <strong className="small">{s.name}</strong>
              <span className="xs muted">{s.startTime?.slice(0, 5)}–{s.endTime?.slice(0, 5)}</span>
              {!s.isActive && <span className="chip chip-gray">Đang khóa</span>}
            </div>
          ))}
        </div>
        {shippers.length === 0 && <div className="empty">Chưa có shipper nào.</div>}
        {shippers.map((sp, i) => {
          const mine = shownTasks.filter(t => t.shipperId === sp.id);
          return (
            <div key={sp.id} style={{ ...gridStyle(sessions.length), borderTop: i ? '1px solid var(--rule)' : 0 }}>
              <div className="row" style={{ padding: '14px 16px', alignItems: 'flex-start' }}>
                <span className="avatar" style={{ background: 'var(--vio-bg)', color: 'var(--vio-ink)' }}>{initials(sp.name)}</span>
                <div>
                  <strong className="small">{sp.name}</strong>
                  <p className="xs ink2">{mine.length} lượt · {mine.filter(t => t.deliveryStatus === 'DELIVERED').length} xong</p>
                </div>
              </div>
              {sessions.map(s => {
                const cell = mine.filter(t => t.sessionId === s.id);
                return (
                  <div key={s.id} className="col" style={{ padding: 10, borderLeft: '1px solid var(--rule)', minHeight: 76 }}>
                    {cell.length === 0 && <span className="xs" style={{ margin: 'auto', color: 'var(--rule-2)' }}>Trống</span>}
                    {cell.map(t => <TaskCard key={t.id} t={t} />)}
                  </div>
                );
              })}
            </div>
          );
        })}
      </section>
    </>
  );
}

// Thẻ 1 lượt đã phân công
function TaskCard({ t }) {
  const st = DELIVERY_STATUS[t.deliveryStatus] || { label: t.deliveryStatus, cls: 'chip-gray' };
  const failed = t.deliveryStatus === 'FAILED';
  return (
    <article style={{ ...cardStyle(t.assignmentType, failed), opacity: t.deliveryStatus === 'DELIVERED' ? 0.6 : 1 }}>
      <div className="row">
        <KindChip kind={t.assignmentType} />
        <span className="mono xs muted">{orderCode(t.orderId)}</span>
        <span className={'chip ' + st.cls} style={{ marginLeft: 'auto' }}>{st.label}</span>
      </div>
      <strong className="small">{t.receiverName || t.customerName}</strong>
      <span className="xs muted">{t.receiverAddress}</span>
      <span className="xs ink2">
        {date(t.expectedDeliveryDate)}
        {t.assignmentType === 'RETURN' && t.totalPrice ? ' · Thu ' + vnd(t.totalPrice) + ' qua VietQR' : ''}
      </span>
      {failed && <span className="xs" style={{ color: 'var(--bad-ink)' }}>Không gặp khách, đơn đã quay lại danh sách chờ phân công</span>}
    </article>
  );
}

function KindChip({ kind }) {
  return kind === 'PICKUP'
    ? <span className="chip" style={{ background: 'var(--sun)', color: 'var(--sun-ink)' }}>Lấy đồ</span>
    : <span className="chip chip-ok">Giao đồ</span>;
}

// Viền trái: vàng nhạt = lấy đồ, xanh = giao đồ, đỏ = thất bại
function cardStyle(kind, failed) {
  const color = failed ? 'var(--bad-ink)' : kind === 'PICKUP' ? '#9CCBFF' : 'var(--accent)';
  return {
    display: 'flex', flexDirection: 'column', gap: 6, padding: '8px 10px', borderRadius: 10,
    background: 'var(--surface)', border: '1px solid var(--rule)', borderLeft: '4px solid ' + color, boxShadow: 'var(--shadow-sm)'
  };
}

function gridStyle(n) {
  return { display: 'grid', gridTemplateColumns: `200px repeat(${n}, minmax(210px, 1fr))`, minWidth: 200 + n * 210 };
}

/* ---------- Tab 2: khu vực & phí ---------- */
function Areas({ areas, load, flash }) {
  const [fees, setFees] = useState({});          // phí đang sửa, theo id
  const [newArea, setNewArea] = useState({ name: '', fee: '' });

  async function saveFee(a) {
    const fee = Number(fees[a.id] ?? a.feePerTurn);
    try {
      await api.put('/api/delivery-areas/' + a.id, { name: a.name, feePerTurn: fee, isActive: a.isActive });
      flash('Đã lưu phí ' + a.name);
      load();
    } catch (e) { flash(e.message); }
  }

  async function toggle(a) {
    try { await api.put('/api/delivery-areas/' + a.id + '/toggle-active'); load(); }
    catch (e) { flash(e.message); }
  }

  async function add() {
    try {
      await api.post('/api/delivery-areas', { name: newArea.name, feePerTurn: Number(newArea.fee) || 0, isActive: true });
      setNewArea({ name: '', fee: '' });
      flash('Đã thêm khu vực');
      load();
    } catch (e) { flash(e.message); }
  }

  return (
    <>
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
        {areas.map(a => (
          <div key={a.id} className="card card-pad col" style={{ gap: 12, opacity: a.isActive ? 1 : 0.65 }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <strong>{a.name}</strong>
              <span className={'chip ' + (a.isActive ? 'chip-ok' : 'chip-gray')}>{a.isActive ? 'Đang nhận' : 'Tạm ngưng'}</span>
            </div>
            <div>
              <label className="lbl" htmlFor={'fee' + a.id}>Phí mỗi lượt (đồng)</label>
              <div className="row">
                <input id={'fee' + a.id} className="in" type="number" min="0" value={fees[a.id] ?? a.feePerTurn}
                  onChange={e => setFees({ ...fees, [a.id]: e.target.value })} />
                <button className="btn btn-sm" onClick={() => saveFee(a)}>Lưu</button>
              </div>
            </div>
            <button className="btn" onClick={() => toggle(a)}>{a.isActive ? 'Ngưng nhận đơn mới' : 'Mở lại khu vực'}</button>
          </div>
        ))}

        {/* Thẻ thêm khu vực mới */}
        <div className="card card-pad col" style={{ gap: 12, borderStyle: 'dashed' }}>
          <strong>Thêm khu vực</strong>
          <input className="in" placeholder="VD Phường 5, Gò Vấp" value={newArea.name} onChange={e => setNewArea({ ...newArea, name: e.target.value })} />
          <input className="in" type="number" min="0" placeholder="Phí mỗi lượt (đồng)" value={newArea.fee} onChange={e => setNewArea({ ...newArea, fee: e.target.value })} />
          <button className="btn btn-primary" onClick={add}>Thêm</button>
        </div>
      </section>
      <p className="small muted">Mỗi đơn online tính 2 lượt (lấy + giao). Khu vực tạm ngưng sẽ không hiện trong app khách; đơn đã đặt giữ phí cũ.</p>
    </>
  );
}

/* ---------- Tab 3: buổi giao ---------- */
function Slots({ sessions, tasks, load, flash }) {
  const [times, setTimes] = useState({});        // giờ đang sửa, theo id

  async function save(s) {
    const t = times[s.id] || {};
    try {
      // Backend ghi đè isActive nên phải gửi kèm
      await api.put('/api/delivery-sessions/' + s.id, {
        name: s.name, startTime: t.start || s.startTime, endTime: t.end || s.endTime, isActive: s.isActive
      });
      flash('Đã lưu buổi ' + s.name);
      load();
    } catch (e) { flash(e.message); }
  }

  async function toggle(s) {
    try { await api.put('/api/delivery-sessions/' + s.id + '/toggle-active'); load(); }
    catch (e) { flash(e.message); }
  }

  const setTime = (id, key, value) => setTimes({ ...times, [id]: { ...times[id], [key]: value } });

  return (
    <>
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 14 }}>
        {sessions.map(s => (
          <div key={s.id} className="card card-pad col" style={{ gap: 10, opacity: s.isActive ? 1 : 0.65 }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <strong style={{ fontSize: 24, fontWeight: 600 }}>{s.name}</strong>
              <span className={'chip ' + (s.isActive ? 'chip-ok' : 'chip-gray')}>{s.isActive ? 'Đang mở' : 'Đang khóa'}</span>
            </div>
            <div className="row">
              <input className="in" type="time" aria-label="Giờ bắt đầu" value={(times[s.id]?.start || s.startTime || '').slice(0, 5)}
                onChange={e => setTime(s.id, 'start', e.target.value)} />
              <span className="muted">–</span>
              <input className="in" type="time" aria-label="Giờ kết thúc" value={(times[s.id]?.end || s.endTime || '').slice(0, 5)}
                onChange={e => setTime(s.id, 'end', e.target.value)} />
            </div>
            <span className="small muted">{tasks.filter(t => t.sessionId === s.id && t.expectedDeliveryDate === TODAY).length} lượt hôm nay</span>
            <div className="row">
              <button className="btn btn-sm" style={{ flex: 1 }} onClick={() => save(s)}>Lưu giờ</button>
              <button className="btn btn-sm" style={{ flex: 1 }} onClick={() => toggle(s)}>{s.isActive ? 'Khóa buổi' : 'Mở lại buổi'}</button>
            </div>
          </div>
        ))}
      </section>
      <p className="small muted">Buổi bị khóa thì khách không chọn được nữa; lượt đã hẹn vẫn giữ nguyên.</p>
    </>
  );
}
