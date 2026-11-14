import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { DELIVERY_STATUS } from '../../constants/status';
import { orderCode, initials, vnd, slotText } from '../../utils/format';
import Icon from '../../components/common/Icon';
import { useAuth } from '../../context/AuthContext';
import { PageHeader, Tabs, Modal, Loading, Empty, ErrorBox, useToast } from '../../components/common/ui';
import './GiaoNhan.css';

const TODAY = new Date().toLocaleDateString('sv-SE'); // "2026-11-13" theo giờ máy
const TABS = [{ key: 'trips', label: 'Lượt giao nhận' }, { key: 'areas', label: 'Khu vực & phí' }, { key: 'slots', label: 'Buổi giao' }];
const TYPES = [['ALL', 'Tất cả'], ['PICKUP', 'Lấy đồ'], ['RETURN', 'Giao đồ']];
const hhmm = (t) => (t || '').slice(0, 5);
const onOff = (on) => <span className={'chip ' + (on ? 'chip-ok' : 'chip-gray')}>{on ? 'Đang dùng' : 'Tạm ngưng'}</span>;

// Màn điều phối giao nhận: nhân viên quầy chỉ phân công shipper; quản lý thêm khu vực + phí, buổi giao
export default function GiaoNhan() {
  const isAdmin = useAuth().user?.roleName === 'ADMIN';
  const [tab, setTab] = useState('trips');
  const [tasks, setTasks] = useState([]);       // các lượt đã phân công
  const [orders, setOrders] = useState([]);
  const [shippers, setShippers] = useState([]);
  const [areas, setAreas] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editArea, setEditArea] = useState(null); // null = đóng, {} = thêm, area = sửa
  const [editSlot, setEditSlot] = useState(null);
  const [toast, showToast] = useToast();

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
    }).catch(err => showToast(err.message, true))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  // Bật / tắt khu vực hoặc buổi (hỏi lại trước)
  async function toggle(url, question) {
    if (!window.confirm(question)) return;
    try { await api.put(url + '/toggle-active'); load(); }
    catch (e) { showToast(e.message, true); }
  }

  const done = (msg) => { showToast(msg); setEditArea(null); setEditSlot(null); load(); };

  return (
    <div className="page">
      <PageHeader title="Giao nhận">
        {tab === 'areas' && <button className="btn btn-primary" onClick={() => setEditArea({})}><Icon name="plus" />Thêm khu vực</button>}
      </PageHeader>
      {isAdmin && <Tabs items={TABS} value={tab} onChange={setTab} />}

      {loading ? <Loading /> : <>
        {tab === 'trips' && <Trips {...{ tasks, orders, shippers, sessions, load, showToast }} />}
        {tab === 'areas' && <Areas areas={areas} onEdit={setEditArea} toggle={toggle} />}
        {tab === 'slots' && <Slots sessions={sessions} tasks={tasks} onEdit={setEditSlot} toggle={toggle} />}
      </>}

      {editArea && <AreaModal area={editArea} onClose={() => setEditArea(null)} onSaved={done} />}
      {editSlot && <SlotModal slot={editSlot} onClose={() => setEditSlot(null)} onSaved={done} />}
      {toast}
    </div>
  );
}

/* ---------- Tab 1: lượt giao nhận ---------- */
function Trips({ tasks, orders, shippers, sessions, load, showToast }) {
  const [type, setType] = useState('ALL');
  const [day, setDay] = useState(TODAY);        // bảng điều phối xem theo từng ngày

  // Đơn đã có lượt (chưa thất bại) cho loại này thì không cần phân công nữa
  const hasTask = (orderId, kind) => tasks.some(t => t.orderId === orderId && t.assignmentType === kind && t.deliveryStatus !== 'FAILED');

  // Việc chưa phân công: đơn hẹn lấy tại nhà đang chờ, hoặc đơn giặt xong cần giao về.
  // Chỉ đơn còn giao tận nhà (có số nhà): hụt 2 lần thì backend bỏ địa chỉ, khách tự tới quầy (R11)
  const atHome = (o) => (o.isDelivery ?? o.isPickup) && o.receiverStreet;
  const needs = [
    ...orders.filter(o => o.isPickup && o.status === 'PENDING' && !hasTask(o.id, 'PICKUP')).map(o => ({ order: o, kind: 'PICKUP' })),
    ...orders.filter(o => atHome(o) && (o.status === 'READY_FOR_PICKUP' || o.status === 'FAILED') && !hasTask(o.id, 'RETURN')).map(o => ({ order: o, kind: 'RETURN' }))
  ];

  const inDay = tasks.filter(t => t.expectedDeliveryDate === day);
  const byType = (list, key) => list.filter(x => key === 'ALL' || (x.assignmentType || x.kind) === key);
  const typeTabs = TYPES.map(([key, label]) => ({ key, label, count: byType(inDay, key).length + byType(needs, key).length }));

  const stats = [
    ['Lượt lấy', inDay.filter(t => t.assignmentType === 'PICKUP').length],
    ['Lượt giao', inDay.filter(t => t.assignmentType === 'RETURN').length],
    ['Chưa phân công', needs.length],
    ['Giao không thành', inDay.filter(t => t.deliveryStatus === 'FAILED').length, 'gn-bad']
  ];

  return (
    <>
      <section className="gn-stats">
        {stats.map(([label, value, cls]) => (
          <div key={label} className="stat"><span className="small muted">{label}</span><span className={'fig ' + (cls || '')}>{value}</span></div>
        ))}
      </section>

      {/* Lọc loại lượt + ngày */}
      <div className="toolbar">
        <Tabs items={typeTabs} value={type} onChange={setType} />
        <span className="spacer" />
        <label className="small muted" htmlFor="day">Ngày</label>
        <input id="day" className="in gn-day" type="date" value={day} onChange={e => setDay(e.target.value || TODAY)} />
        {day !== TODAY && <button className="btn btn-quiet btn-sm" onClick={() => setDay(TODAY)}>Hôm nay</button>}
      </div>

      <NeedsPanel needs={byType(needs, type)} {...{ tasks, shippers, sessions, day, load, showToast }} />
      <DispatchBoard tasks={byType(inDay, type)} shippers={shippers} sessions={sessions} />
    </>
  );
}

// Khối việc chưa phân công (mục 4.3.1): đơn gom theo phường, tick từng đơn hoặc cả phường, chọn shipper rồi phân công một lần
function NeedsPanel({ needs, tasks, shippers, sessions, day, load, showToast }) {
  const [pickSession, setPickSession] = useState({}); // buổi đã đổi cho từng lượt
  const [picked, setPicked] = useState([]);           // các lượt đang tick
  const [shipperId, setShipperId] = useState('');     // '' = người đang giữ ít lượt nhất
  const activeSessions = sessions.filter(s => s.isActive);
  const keyOf = (need) => need.kind + need.order.id;

  // Số lượt đang giữ của mỗi shipper (chưa xong): người ít nhất được chọn sẵn
  const loadOf = (id) => tasks.filter(t => t.shipperId === id && (t.deliveryStatus === 'ASSIGNED' || t.deliveryStatus === 'DELIVERING')).length;
  const ship = Number(shipperId) || [...shippers].sort((a, b) => loadOf(a.id) - loadOf(b.id))[0]?.id;

  // Buổi + ngày khách hẹn lúc đặt (lấy: buổi lấy, giao: buổi giao); buổi đã tắt hoặc ngày đã qua thì dùng mặc định
  const wantSession = (need) => {
    const id = need.kind === 'PICKUP' ? need.order.pickupSessionId : need.order.returnSessionId;
    return activeSessions.some(s => s.id === id) ? id : activeSessions[0]?.id;
  };
  const wantDate = (need) => {
    const d = need.kind === 'PICKUP' ? need.order.pickupDate : need.order.returnDate;
    return d && d >= TODAY ? d : (day || TODAY);
  };

  // Gom theo phường
  const groups = {};
  needs.forEach(n => (groups[n.order.deliveryAreaName || 'Chưa có khu vực'] ||= []).push(n));
  const chosen = needs.filter(n => picked.includes(keyOf(n)));
  const tick = (keys, on) => setPicked(on ? [...new Set([...picked, ...keys])] : picked.filter(k => !keys.includes(k)));

  // Phân công các lượt đã tick cho shipper đang chọn
  async function assign() {
    try {
      for (const need of chosen) {
        await api.post('/api/delivery-assignments', {
          orderId: need.order.id,
          assignmentType: need.kind,
          deliveryStaffId: ship,
          deliverySessionId: Number(pickSession[keyOf(need)] || wantSession(need)),
          expectedDeliveryDate: wantDate(need)
        });
      }
      showToast(`Đã phân công ${chosen.length} lượt cho ${shippers.find(sp => sp.id === ship)?.name}`);
    } catch (e) { showToast(e.message, true); }
    setPicked([]);
    load();
  }

  return (
    <section className="card tbl-wrap">
      <div className="row gn-needs-head">
        <h2 className="section-title">Chưa phân công</h2>
        <span className="spacer" />
        {shippers.length === 0 ? <span className="xs err">Chưa có nhân viên shipper.</span> : (
          <select className="in gn-ship" aria-label="Shipper" value={ship || ''} onChange={e => setShipperId(e.target.value)}>
            {shippers.map(sp => <option key={sp.id} value={sp.id}>{sp.name} · đang giữ {loadOf(sp.id)} lượt</option>)}
          </select>
        )}
        <button className="btn btn-primary" disabled={!chosen.length || !ship} onClick={assign}>
          <Icon name="truck" />Phân công{chosen.length ? ` ${chosen.length} lượt` : ''}
        </button>
      </div>
      {needs.length === 0 ? <p className="small muted gn-none">Không còn lượt nào chờ phân công.</p> : (
        <table className="tbl gn-needs">
          <thead><tr><th></th><th>Việc</th><th>Đơn</th><th>Khách</th><th>Địa chỉ</th><th>Khách hẹn</th><th>Buổi đi</th></tr></thead>
          <tbody>
            {Object.entries(groups).map(([area, list]) => {
              const keys = list.map(keyOf);
              return [
                <tr key={area} className="gn-area">
                  <td><input type="checkbox" aria-label={'Chọn cả ' + area} checked={keys.every(k => picked.includes(k))} onChange={e => tick(keys, e.target.checked)} /></td>
                  <td colSpan={6}><strong>{area}</strong> <span className="muted">· {list.length} lượt</span></td>
                </tr>,
                ...list.map(need => {
                  const key = keyOf(need);
                  const o = need.order;
                  const want = need.kind === 'PICKUP' ? slotText(o.pickupDate, o.pickupSessionName) : slotText(o.returnDate, o.returnSessionName);
                  return (
                    <tr key={key}>
                      <td><input type="checkbox" aria-label={'Chọn ' + orderCode(o.id)} checked={picked.includes(key)} onChange={e => tick([key], e.target.checked)} /></td>
                      <td><KindChip kind={need.kind} /></td>
                      <td className="mono">{orderCode(o.id)}</td>
                      <td>{o.receiverName || o.customerName}</td>
                      <td className="ink2">{o.receiverStreet || 'Chưa có địa chỉ'}</td>
                      <td>{(need.kind === 'PICKUP' ? o.pickupDate : o.returnDate) ? want : <span className="muted">Chưa hẹn</span>}</td>
                      <td>
                        <select className="in gn-select" aria-label="Buổi đi" value={pickSession[key] || wantSession(need) || ''}
                          onChange={e => setPickSession({ ...pickSession, [key]: e.target.value })}>
                          {activeSessions.map(s => <option key={s.id} value={s.id}>{s.name} ({hhmm(s.startTime)}–{hhmm(s.endTime)})</option>)}
                        </select>
                      </td>
                    </tr>
                  );
                })
              ];
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}

// Bảng điều phối: hàng = shipper, cột = buổi
function DispatchBoard({ tasks, shippers, sessions }) {
  const grid = { '--n': sessions.length };
  return (
    <section className="card tbl-wrap">
      <div className="gn-grid gn-grid-head" style={grid}>
        <div className="xs muted gn-cell">Shipper</div>
        {sessions.map(s => (
          <div key={s.id} className="row gn-cell gn-col">
            <strong className="small">{s.name}</strong>
            <span className="xs muted">{hhmm(s.startTime)}–{hhmm(s.endTime)}</span>
            {!s.isActive && <span className="chip chip-gray">Tạm ngưng</span>}
          </div>
        ))}
      </div>
      {shippers.length === 0 && <Empty text="Chưa có shipper nào." />}
      {shippers.map(sp => {
        // Lượt chưa xong xếp trước, xong rồi xuống cuối
        const mine = tasks.filter(t => t.shipperId === sp.id).sort((a, b) => (a.deliveryStatus === 'DELIVERED') - (b.deliveryStatus === 'DELIVERED'));
        return (
          <div key={sp.id} className="gn-grid gn-grid-row" style={grid}>
            <div className="row gn-cell gn-who">
              <span className="avatar gn-vio">{initials(sp.name)}</span>
              <div>
                <strong className="small">{sp.name}</strong>
                <p className="xs ink2">{mine.length} lượt · {mine.filter(t => t.deliveryStatus === 'DELIVERED').length} xong</p>
              </div>
            </div>
            {sessions.map(s => {
              const cell = mine.filter(t => t.sessionId === s.id);
              return (
                <div key={s.id} className="col gn-slot">
                  {cell.length === 0 && <span className="xs gn-blank">Trống</span>}
                  {cell.map(t => <TaskCard key={t.id} t={t} />)}
                </div>
              );
            })}
          </div>
        );
      })}
    </section>
  );
}

// 1 lượt đã phân công, gọn 2 dòng (viền trái theo loại, đỏ khi thất bại); ô nhiều lượt thì tự cuộn
function TaskCard({ t }) {
  const st = DELIVERY_STATUS[t.deliveryStatus] || { label: t.deliveryStatus, cls: 'chip-gray' };
  const failed = t.deliveryStatus === 'FAILED';
  const money = t.assignmentType === 'RETURN' && t.totalPrice ? ' · thu ' + vnd(t.totalPrice) : '';
  return (
    <article className={'gn-task gn-' + (failed ? 'FAILED' : t.assignmentType) + (t.deliveryStatus === 'DELIVERED' ? ' gn-done' : '')}
      title={failed ? 'Không thành: đơn chờ phân lại; giao hụt 2 lần thì khách tự tới quầy' : undefined}>
      <div className="row">
        <KindChip kind={t.assignmentType} />
        <span className="mono xs">{orderCode(t.orderId)}</span>
        <span className={'chip gn-push ' + st.cls}>{st.label}</span>
      </div>
      <span className="xs gn-line"><strong>{t.receiverName || t.customerName}</strong> · {t.receiverAddress}{money}</span>
    </article>
  );
}

function KindChip({ kind }) {
  return kind === 'PICKUP' ? <span className="chip gn-chip-pickup">Lấy đồ</span> : <span className="chip chip-ok">Giao đồ</span>;
}

/* ---------- Tab 2: khu vực & phí ---------- */
function Areas({ areas, onEdit, toggle }) {
  return (
    <>
      {areas.length === 0 ? <Empty text="Chưa có khu vực nào." /> : (
        <section className="gn-cards">
          {areas.map(a => (
            <div key={a.id} className={'card card-pad col' + (a.isActive ? '' : ' gn-off')}>
              <div className="row"><strong>{a.name}</strong><span className="spacer" />{onOff(a.isActive)}</div>
              <span className="small ink2">Phí mỗi lượt: <b>{vnd(a.feePerTurn)}</b></span>
              <div className="row gn-btns">
                <button className="btn btn-sm" onClick={() => onEdit(a)}>Sửa</button>
                <button className="btn btn-sm" onClick={() => toggle('/api/delivery-areas/' + a.id,
                  a.isActive ? 'Tạm ngưng khu vực "' + a.name + '"? Khách sẽ không chọn được khu vực này.' : 'Dùng lại khu vực "' + a.name + '"?')}>
                  {a.isActive ? 'Tạm ngưng' : 'Dùng lại'}
                </button>
              </div>
            </div>
          ))}
        </section>
      )}
      <p className="small muted">Mỗi đơn online tính 2 lượt (lấy + giao). Khu vực tạm ngưng sẽ không hiện trong app khách; đơn đã đặt giữ phí cũ.</p>
    </>
  );
}

// Hộp thoại thêm / sửa khu vực (area.id có = sửa)
function AreaModal({ area, onClose, onSaved }) {
  const [name, setName] = useState(area.name || '');
  const [fee, setFee] = useState(area.feePerTurn ?? '');
  const [error, setError] = useState('');

  async function save() {
    if (!name.trim()) return setError('Chưa nhập tên khu vực.');
    const body = { name: name.trim(), feePerTurn: Number(fee) || 0, isActive: area.id ? area.isActive : true };
    try {
      if (area.id) await api.put('/api/delivery-areas/' + area.id, body);
      else await api.post('/api/delivery-areas', body);
      onSaved(area.id ? 'Đã lưu ' + body.name : 'Đã thêm khu vực');
    } catch (e) { setError(e.message); }
  }

  return (
    <Modal title={area.id ? 'Sửa khu vực' : 'Thêm khu vực'} onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-primary" onClick={save}>Lưu</button></>}>
      <div><label className="lbl" htmlFor="areaName">Tên khu vực *</label><input id="areaName" className="in" placeholder="VD Phường 5, Gò Vấp" value={name} onChange={e => setName(e.target.value)} /></div>
      <div><label className="lbl" htmlFor="areaFee">Phí mỗi lượt (đồng)</label><input id="areaFee" className="in" type="number" min="0" value={fee} onChange={e => setFee(e.target.value)} /></div>
      <ErrorBox text={error} />
    </Modal>
  );
}

/* ---------- Tab 3: buổi giao ---------- */
function Slots({ sessions, tasks, onEdit, toggle }) {
  return (
    <>
      {sessions.length === 0 ? <Empty text="Chưa có buổi giao nào." /> : (
        <section className="gn-cards">
          {sessions.map(s => (
            <div key={s.id} className={'card card-pad col' + (s.isActive ? '' : ' gn-off')}>
              <div className="row"><h2 className="section-title">{s.name}</h2><span className="spacer" />{onOff(s.isActive)}</div>
              <span className="small ink2">{hhmm(s.startTime)} – {hhmm(s.endTime)}</span>
              <span className="small muted">{tasks.filter(t => t.sessionId === s.id && t.expectedDeliveryDate === TODAY).length} lượt hôm nay</span>
              <div className="row gn-btns">
                <button className="btn btn-sm" onClick={() => onEdit(s)}>Sửa</button>
                <button className="btn btn-sm" onClick={() => toggle('/api/delivery-sessions/' + s.id,
                  s.isActive ? 'Tạm ngưng buổi "' + s.name + '"? Khách sẽ không chọn được buổi này.' : 'Dùng lại buổi "' + s.name + '"?')}>
                  {s.isActive ? 'Tạm ngưng' : 'Dùng lại'}
                </button>
              </div>
            </div>
          ))}
        </section>
      )}
      <p className="small muted">Buổi tạm ngưng thì khách không chọn được nữa; lượt đã hẹn vẫn giữ nguyên.</p>
    </>
  );
}

// Hộp thoại sửa giờ của một buổi
function SlotModal({ slot, onClose, onSaved }) {
  const [start, setStart] = useState(hhmm(slot.startTime));
  const [end, setEnd] = useState(hhmm(slot.endTime));
  const [error, setError] = useState('');
  // Giờ không đổi thì gửi lại đúng giá trị cũ
  const keep = (v, old) => (!v || v === hhmm(old) ? old : v);

  async function save() {
    try {
      // Backend ghi đè isActive nên phải gửi kèm
      await api.put('/api/delivery-sessions/' + slot.id, {
        name: slot.name, startTime: keep(start, slot.startTime), endTime: keep(end, slot.endTime), isActive: slot.isActive
      });
      onSaved('Đã lưu buổi ' + slot.name);
    } catch (e) { setError(e.message); }
  }

  return (
    <Modal title={'Sửa buổi ' + slot.name} onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-primary" onClick={save}>Lưu</button></>}>
      <div className="grid-form">
        <div><label className="lbl" htmlFor="slotStart">Giờ bắt đầu</label><input id="slotStart" className="in" type="time" value={start} onChange={e => setStart(e.target.value)} /></div>
        <div><label className="lbl" htmlFor="slotEnd">Giờ kết thúc</label><input id="slotEnd" className="in" type="time" value={end} onChange={e => setEnd(e.target.value)} /></div>
      </div>
      <ErrorBox text={error} />
    </Modal>
  );
}
