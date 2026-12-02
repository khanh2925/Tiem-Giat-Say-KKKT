import { useEffect, useState } from 'react';
import { App, Button, Card, Checkbox, DatePicker, Flex, Form, Input, Modal, Popconfirm, Select, Space, Table, Tag, TimePicker, Typography, theme } from 'antd';
import dayjs from 'dayjs';
import { api } from '../../services/api';
import { orderCode, vnd, slotText } from '../../utils/format';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { useAuth } from '../../context/AuthContext';
import { PageHeader, Tabs, SearchBox, Loading, MoneyInput, FULL_H, TABLE_Y, NameAvatar } from '../../components/common/ui';

const TODAY = new Date().toLocaleDateString('sv-SE'); // "2026-11-13" theo giờ máy
// Quản lý: thiết lập khu vực, phí, buổi giao. Nhân viên quầy: phân công lượt lấy / giao cho shipper (một phần của Quản lý đơn hàng)
const TABS = [{ key: 'areas', label: 'Khu vực & phí' }, { key: 'slots', label: 'Buổi giao' }];
const hhmm = (t) => (t || '').slice(0, 5);
const onOff = (on) => <Tag color={on ? 'success' : 'default'}>{on ? 'Đang dùng' : 'Tạm ngưng'}</Tag>;
const FULL = FULL_H;
// Tab lượt giao nhận: hàng lọc (58px) phía trên, bên dưới 1 khung cao tới đáy màn hình
const TRIPS = 'calc(100dvh - 196px)';
const shortSession = (name) => (name || '').split(' (')[0];   // "Sáng (08:00–11:00)" -> "Sáng"

// Điều phối giao nhận: nhân viên quầy chỉ phân công shipper; quản lý thêm khu vực + phí, buổi giao
export default function GiaoNhan() {
  const { message } = App.useApp();
  const isAdmin = useAuth().user?.roleName === 'ADMIN';
  const [tab, setTab] = useState(isAdmin ? 'areas' : 'trips');
  const [view, setView] = useState('needs');
  const [tasks, setTasks] = useState([]);       // các lượt đã phân công
  const [orders, setOrders] = useState([]);
  const [shippers, setShippers] = useState([]);
  const [areas, setAreas] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editArea, setEditArea] = useState(null); // null = đóng, {} = thêm, area = sửa
  const [editSlot, setEditSlot] = useState(null);
  const [q, setQ] = useState('');                 // ô tìm lượt giao nhận (đặt ở tiêu đề như các trang khác)

  // Tải hết dữ liệu cần cho cả 3 tab
  function load() {
    return Promise.all([
      api.get('/api/delivery-assignments/my-tasks'), // không truyền staffId = lấy tất cả lượt
      api.get('/api/orders'),
      api.get('/api/employees'),
      api.get('/api/delivery-areas'),
      api.get('/api/delivery-sessions')
    ]).then(([t, o, e, a, s]) => {
      setTasks(t); setOrders(o); setAreas(a); setSessions(s);
      setShippers(e.filter(x => x.roleName === 'SHIPPER'));
      return { tasks: t, orders: o };
    }).catch(err => { message.error(err.message); return false; })
      .finally(() => setLoading(false));
  }
  useEffect(() => { load(); }, []);

  // Bật / tắt khu vực hoặc buổi (Popconfirm đã hỏi lại trên nút)
  const toggle = (url) => api.put(url + '/toggle-active').then(load).catch(e => message.error(e.message));
  // Xoá khu vực (máy chủ chặn nếu đã có đơn / lượt giao dùng khu vực này)
  const removeArea = (a) => api.del('/api/delivery-areas/' + a.id).then(() => { message.success(`Đã xoá khu vực "${a.name}"`); load(); }).catch(e => message.error(e.message));
  const done = (msg) => { message.success(msg); setEditArea(null); setEditSlot(null); load(); };

  return (
    <div className="page">
      <PageHeader title="Giao nhận" onRefresh={load}>
        {isAdmin && <Tabs items={TABS} value={tab} onChange={setTab} />}
        {tab === 'trips' && <SearchBox value={q} onChange={setQ} placeholder={view === 'history' ? 'Mã đơn' : 'Mã đơn, tên, SĐT, địa chỉ'} />}
        {tab === 'areas' && <Button type="primary" icon={<Icon name="plus" />} onClick={() => setEditArea({})}>Thêm khu vực</Button>}
      </PageHeader>

      {loading ? <Loading /> : <>
        {tab === 'trips' && <Trips {...{ q, tasks, orders, shippers, sessions, load, view, setView }} />}
        {tab === 'areas' && <Areas areas={areas} onEdit={setEditArea} toggle={toggle} remove={removeArea} />}
        {tab === 'slots' && <Slots sessions={sessions} tasks={tasks} onEdit={setEditSlot} toggle={toggle} />}
      </>}

      {editArea && <AreaModal area={editArea} onClose={() => setEditArea(null)} onSaved={done} />}
      {editSlot && <SlotModal slot={editSlot} onClose={() => setEditSlot(null)} onSaved={done} />}
    </div>
  );
}

/* ---------- Lượt giao nhận (nhân viên quầy) ---------- */
const KINDS = [['PICKUP', 'Lấy đồ'], ['RETURN', 'Giao đồ']];
const kindOf = (x) => x.assignmentType || x.kind;
// Bỏ dấu, viết thường để tìm "nguyen van luong" ra "Nguyễn Văn Lượng"
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[\s-]/g, '');
const nowHM = () => new Date().toTimeString().slice(0, 5);
const daysLate = (d) => Math.round((new Date(TODAY) - new Date(d)) / 86400000);
const MIN_GAP = 2;

// Nếu đổi lịch lấy đồ khiến khoảng cách tới lịch giao < MIN_GAP (2 buổi), tính ra buổi giao sớm nhất hợp lệ
function calcPushedReturn(order, pickupDate, pickupSessionId, sessions) {
  if (!order?.returnDate || !order?.returnSessionId || !sessions?.length) return null;
  const all = [...sessions].sort((a, b) => a.startTime.localeCompare(b.startTime));
  const pPos = all.findIndex(s => s.id === pickupSessionId);
  const rPos = all.findIndex(s => s.id === order.returnSessionId);
  if (pPos < 0 || rPos < 0) return null;
  const toDays = (d) => Math.round(new Date(d + 'T00:00:00Z').getTime() / 86400000);
  const pIdx = toDays(pickupDate) * all.length + pPos;
  const rIdx = toDays(order.returnDate) * all.length + rPos;
  if (rIdx - pIdx >= MIN_GAP) return null;
  const minIdx = pIdx + MIN_GAP;
  const baseDay = dayjs(pickupDate).add(Math.floor(minIdx / all.length) - toDays(pickupDate), 'day');
  const startPos = ((minIdx % all.length) + all.length) % all.length;
  for (let offset = 0; offset < all.length * 7; offset++) {
    const idx = (startPos + offset) % all.length;
    const candidate = all[idx];
    if (candidate.isActive) {
      return {
        date: baseDay.add(Math.floor((startPos + offset) / all.length), 'day').format('YYYY-MM-DD'),
        session: candidate
      };
    }
  }
  return null;
}

function unassignedTrips(orders, tasks) {
  // Đơn đã có lượt (chưa thất bại) cho loại này thì không cần phân công nữa
  const hasTask = (orderId, kind) => tasks.some(t => t.orderId === orderId && t.assignmentType === kind && t.deliveryStatus !== 'FAILED');
  // Việc chưa phân công: đơn hẹn lấy tại nhà đang chờ, hoặc đơn giặt xong cần giao về.
  // Chỉ đơn còn giao tận nhà (có số nhà): hụt 2 lần thì backend bỏ địa chỉ, khách tự tới quầy (R11)
  const atHome = (o) => (o.isDelivery ?? o.isPickup) && o.receiverStreet;
  return [
    ...orders.filter(o => o.isPickup && o.status === 'PENDING' && !hasTask(o.id, 'PICKUP')).map(o => ({ order: o, kind: 'PICKUP' })),
    ...orders.filter(o => atHome(o) && (o.status === 'READY_FOR_PICKUP' || o.status === 'FAILED') && !hasTask(o.id, 'RETURN')).map(o => ({ order: o, kind: 'RETURN' }))
  ];
}

function Trips({ q, tasks, orders, shippers, sessions, load, view, setView }) {
  const [kinds, setKinds] = useState([]);      // ô tích Lấy đồ / Giao đồ (rỗng = cả hai)
  const [day, setDay] = useState(TODAY);       // ngày xem ở tab Đã phân công
  const needs = unassignedTrips(orders, tasks);

  // Tìm theo mã đơn, tên, SĐT, địa chỉ
  const key = norm(q);
  const hit = (...parts) => !key || norm(parts.join(' ')).includes(key);
  const needList = needs.filter(({ order: o }) => hit(orderCode(o.id), o.id, o.receiverName, o.customerName, o.customerPhone, o.receiverPhone, o.receiverStreet));
  const dayTasks = tasks.filter(t => t.expectedDeliveryDate === day);
  const taskList = dayTasks.filter(t => hit(orderCode(t.orderId), t.orderId, t.receiverName, t.customerName, t.receiverPhone, t.receiverAddress));
  const dayShipperIds = new Set(dayTasks.map(t => t.shipperId));
  const activeShippers = shippers.filter(sp => sp.active);
  const current = view === 'needs' ? needList : taskList;
  const byKind = (list) => list.filter(x => !kinds.length || kinds.includes(kindOf(x)));

  return (
    <>
      <Flex align="center" gap={12} wrap>
        <Tabs value={view} onChange={setView} items={[
          { key: 'needs', label: 'Chưa phân công', count: needList.length },
          { key: 'board', label: 'Đã phân công', count: taskList.length },
          { key: 'history', label: 'Lịch sử' }
        ]} />
        {view !== 'history' && <Checkbox.Group value={kinds} onChange={setKinds} aria-label="Lọc lấy đồ / giao đồ"
          options={KINDS.map(([value, label]) => ({ value, label: `${label} (${current.filter(x => kindOf(x) === value).length})` }))} />}
        <span style={{ flex: 1 }} />
        {view === 'board' && <>
          <DatePicker format="DD/MM/YYYY" allowClear={false} value={dayjs(day)} onChange={d => setDay(d ? d.format('YYYY-MM-DD') : TODAY)} aria-label="Xem ngày" />
          {day !== TODAY && <Button onClick={() => setDay(TODAY)}>Hôm nay</Button>}
        </>}
      </Flex>

      {view === 'needs' && <NeedsPanel needs={byKind(needList)} shippers={activeShippers} {...{ tasks, sessions, load }} />}
      {view === 'board' && <DispatchBoard tasks={byKind(taskList)} allTasks={tasks} orders={orders} shippers={shippers.filter(sp => sp.active || dayShipperIds.has(sp.id))} activeShippers={activeShippers} {...{ day, sessions, load }} />}
      {view === 'history' && <AssignmentHistory {...{ q, shippers, tasks }} />}
    </>
  );
}

function AssignmentHistory({ q, shippers, tasks }) {
  const [staffId, setStaffId] = useState();
  const [range, setRange] = useState(null);
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const fromDate = range?.[0]?.format('YYYY-MM-DD');
  const toDate = range?.[1]?.format('YYYY-MM-DD');

  useEffect(() => {
    let ignore = false;
    const params = new URLSearchParams();
    if (staffId) params.set('staffId', staffId);
    if (fromDate) params.set('fromDate', fromDate);
    if (toDate) params.set('toDate', toDate);
    setLoading(true);
    setError('');
    api.get(`/api/delivery-assignments/history?${params}`)
      .then(result => { if (!ignore) setRows(result); })
      .catch(err => { if (!ignore) { setRows([]); setError(err.message); } })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [staffId, fromDate, toDate, tasks]);

  const key = norm(q);
  const results = rows.filter(t => !key || norm(orderCode(t.orderId)).includes(key) || String(t.orderId) === key);
  const columns = [
    { title: 'Mã đơn', render: (_, t) => <span className="mono">{orderCode(t.orderId)}</span> },
    { title: 'Ngày hẹn', render: (_, t) => dayjs(t.expectedDeliveryDate).format('DD/MM/YYYY') },
    { title: 'Shipper', dataIndex: 'shipperName' },
    { title: 'Loại lượt', render: (_, t) => <KindChip kind={t.assignmentType} /> },
    { title: 'Trạng thái', render: (_, t) => <StatusChip type="delivery" status={t.deliveryStatus} /> }
  ];

  return (
    <Card title="Lịch sử giao nhận" style={{ height: TRIPS }} extra={
      <Flex gap={8} wrap>
        <Select value={staffId} onChange={setStaffId} allowClear placeholder="Mọi shipper" aria-label="Shipper" style={{ minWidth: 160 }}
          options={shippers.map(sp => ({ value: sp.id, label: sp.active ? sp.name : `${sp.name} (Đã khóa)` }))} />
        <DatePicker.RangePicker value={range} onChange={setRange} format="DD/MM/YYYY" placeholder={['Từ ngày', 'Đến ngày']} />
      </Flex>
    }>
      {error && <Typography.Text type="danger" role="alert">{error}</Typography.Text>}
      <Table rowKey="id" size="small" columns={columns} dataSource={results} loading={loading} pagination={false}
        scroll={{ x: 640, y: `calc(${TRIPS} - 110px)` }} locale={{ emptyText: 'Không có lượt giao nhận phù hợp.' }} />
    </Card>
  );
}

// Lượt chưa phân công (mục 4.3.1): gom theo phường, tick từng lượt hoặc cả phường, chọn ngày + buổi đi, chọn shipper rồi phân công một lần.
// Đi khác lịch khách hẹn (sớm hay muộn) thì hỏi "đã xác nhận với khách chưa", backend đổi lịch hẹn của đơn theo
function NeedsPanel({ needs, tasks, shippers, sessions, load }) {
  const { message, modal } = App.useApp();
  const [plan, setPlan] = useState({});             // ngày + buổi đi đã đổi tay: { [lượt]: { date, sessionId } }
  const [picked, setPicked] = useState([]);         // các lượt đang tick
  const [shipperId, setShipperId] = useState(null); // null = người đang có ít lượt nhất
  const [sending, setSending] = useState(false);
  const active = sessions.filter(s => s.isActive).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const keyOf = (n) => n.kind + n.order.id;
  const sesOf = (id) => active.find(s => s.id === id);
  const ended = (date, id) => date === TODAY && sesOf(id) && hhmm(sesOf(id).endTime) <= nowHM();   // buổi hôm nay đã hết giờ

  // Số lượt chưa xong của mỗi shipper: người ít nhất được chọn sẵn
  const loadOf = (id) => tasks.filter(t => t.shipperId === id && (t.deliveryStatus === 'ASSIGNED' || t.deliveryStatus === 'DELIVERING')).length;
  const ship = Number(shipperId) || [...shippers].sort((a, b) => loadOf(a.id) - loadOf(b.id))[0]?.id;

  // Lịch khách hẹn lúc đặt (lấy: ngày + buổi lấy, giao: ngày + buổi giao)
  const wantOf = ({ order: o, kind }) => kind === 'PICKUP'
    ? { date: o.pickupDate, sessionId: o.pickupSessionId, name: shortSession(o.pickupSessionName) }
    : { date: o.returnDate, sessionId: o.returnSessionId, name: shortSession(o.returnSessionName) };
  // Buổi gần nhất còn đi được: hôm nay nếu còn buổi chưa hết giờ, không thì buổi đầu ngày mai
  const nextSlot = () => {
    const s = active.find(x => !ended(TODAY, x.id));
    return s ? { date: TODAY, sessionId: s.id } : { date: dayjs().add(1, 'day').format('YYYY-MM-DD'), sessionId: active[0]?.id };
  };
  // Mặc định đi đúng lịch khách hẹn; lịch đã qua hoặc buổi đã tắt thì lấy buổi gần nhất
  const planOf = (n) => {
    if (plan[keyOf(n)]) return plan[keyOf(n)];
    const w = wantOf(n);
    return w.date && w.date >= TODAY && sesOf(w.sessionId) && !ended(w.date, w.sessionId) ? { date: w.date, sessionId: w.sessionId } : nextSlot();
  };
  const setPlanOf = (n, patch) => setPlan({ ...plan, [keyOf(n)]: { ...planOf(n), ...patch } });
  const moved = (n) => { const w = wantOf(n), p = planOf(n); return !!(w.date && w.sessionId) && (w.date !== p.date || w.sessionId !== p.sessionId); };

  // Gom theo phường: mỗi phường một dòng tiêu đề, tiếp theo là các lượt của phường đó
  const groups = {};
  needs.forEach(n => (groups[n.order.deliveryAreaName || 'Chưa có khu vực'] ||= []).push(n));
  const rows = Object.entries(groups).flatMap(([area, list]) => [{ key: 'area:' + area, area, keys: list.map(keyOf) }, ...list.map(n => ({ ...n, key: keyOf(n) }))]);
  const chosen = needs.filter(n => picked.includes(keyOf(n)));
  const tick = (keys, on) => setPicked(on ? [...new Set([...picked, ...keys])] : picked.filter(k => !keys.includes(k)));

  // Gửi các lượt đã tick cho shipper đang chọn
  async function send(confirmed) {
    if (sending) return;
    setSending(true);
    const failed = [];
    for (const n of chosen) {
      try {
        const p = planOf(n);
        await api.post('/api/delivery-assignments', {
          orderId: n.order.id, assignmentType: n.kind, deliveryStaffId: ship,
          deliverySessionId: p.sessionId, expectedDeliveryDate: p.date, confirmedWithCustomer: confirmed
        });
      } catch (e) {
        failed.push({ key: keyOf(n), orderId: n.order.id, kind: n.kind, reason: e.message });
      }
    }
    const refreshed = await load();
    const available = refreshed && new Set(unassignedTrips(refreshed.orders, refreshed.tasks).map(keyOf));
    const retry = failed.map(f => f.key).filter(key => !available || available.has(key));
    setPicked(retry);
    setPlan(current => Object.fromEntries(retry.filter(key => current[key]).map(key => [key, current[key]])));
    setSending(false);

    const summary = `Phân công thành công ${chosen.length - failed.length} lượt, lỗi ${failed.length} lượt`;
    if (failed.length) {
      modal.warning({ title: summary, content: (
        <ul>{failed.map(f => <li key={f.key}>{orderCode(f.orderId)} · {f.kind === 'PICKUP' ? 'Lấy đồ' : 'Giao đồ'} · {f.reason}</li>)}</ul>
      ) });
    } else {
      message.success(summary);
    }
  }
  // Có lượt đi khác lịch khách hẹn (hoặc lượt lấy khiến lịch giao phải dời theo) thì hỏi lại trước khi gửi
  function assign() {
    if (sending) return;
    const pushedOf = (n) => n.kind === 'PICKUP' ? calcPushedReturn(n.order, planOf(n).date, planOf(n).sessionId, sessions) : null;
    const list = chosen.filter(n => moved(n) || !!pushedOf(n));
    if (!list.length) return send(false);
    modal.confirm({
      title: 'Lượt đi khác lịch khách hẹn',
      width: 520,
      content: <Flex vertical gap={6}>
        {list.map(n => {
          const pushed = pushedOf(n);
          return (
            <div key={keyOf(n)}>
              <b className="mono">{orderCode(n.order.id)}</b>: khách hẹn {slotText(wantOf(n).date, wantOf(n).name)} → đi {slotText(planOf(n).date, sesOf(planOf(n).sessionId)?.name)}
              {pushed && <div style={{ color: '#d46b08', fontSize: 12.5 }}>
                ↳ Không đủ {MIN_GAP} buổi giặt, hẹn giao tự dời sang <b>{slotText(pushed.date, shortSession(pushed.session.name))}</b>
              </div>}
            </div>
          );
        })}
        <div style={{ marginTop: 8 }}>Đã xác nhận với khách chưa? Lịch hẹn của đơn sẽ cập nhật theo thực tế.</div>
      </Flex>,
      okText: 'Đã xác nhận, phân công',
      cancelText: 'Chưa',
      onOk: () => send(true)
    });
  }

  // Lịch khách hẹn: đã qua thì tô đỏ kèm số ngày quá hẹn
  const wantCell = (n) => {
    const w = wantOf(n);
    if (!w.date) return <Typography.Text type="secondary">Chưa hẹn</Typography.Text>;
    const late = w.date < TODAY ? `quá hẹn ${daysLate(w.date)} ngày` : ended(w.date, w.sessionId) ? 'đã qua giờ' : '';
    return late ? <Typography.Text type="danger">{slotText(w.date, w.name)} · {late}</Typography.Text> : slotText(w.date, w.name);
  };
  // Ngày + buổi đi: chọn lịch khác lịch khách thì ô viền cam (sẽ hỏi xác nhận khi phân công)
  const planCell = (n) => {
    const p = planOf(n), warn = moved(n) ? 'warning' : undefined;
    return (
      <Flex gap={6} onClick={e => e.stopPropagation()}>
        <DatePicker size="small" format="DD/MM" allowClear={false} status={warn} style={{ width: 92 }} aria-label="Ngày đi"
          value={dayjs(p.date)} disabledDate={d => d.isBefore(dayjs(TODAY), 'day') || d.isAfter(dayjs(TODAY).add(3, 'day'), 'day')}
          onChange={d => setPlanOf(n, { date: d.format('YYYY-MM-DD') })} />
        <Select size="small" status={warn} style={{ flex: 1 }} aria-label="Buổi đi" value={p.sessionId} popupMatchSelectWidth={false}
          onChange={v => setPlanOf(n, { sessionId: v })}
          options={active.map(s => ({ value: s.id, label: s.name, disabled: ended(p.date, s.id), time: `${hhmm(s.startTime)}–${hhmm(s.endTime)}` }))}
          optionRender={o => <Flex gap={8} justify="space-between">{o.label}<Typography.Text type="secondary">{o.data.time}</Typography.Text></Flex>} />
      </Flex>
    );
  };

  // Dòng phường chiếm hết các cột còn lại
  const cell = (render) => ({ onCell: (r) => ({ colSpan: r.area ? 0 : 1 }), render: (r) => !r.area && render(r) });
  const columns = [
    { width: 48, align: 'center', render: (r) => r.area
      ? <Checkbox aria-label={'Chọn cả ' + r.area} checked={r.keys.every(k => picked.includes(k))} indeterminate={r.keys.some(k => picked.includes(k)) && !r.keys.every(k => picked.includes(k))} onChange={e => tick(r.keys, e.target.checked)} />
      : <Checkbox aria-label={'Chọn ' + orderCode(r.order.id)} checked={picked.includes(r.key)} onChange={e => tick([r.key], e.target.checked)} /> },
    { title: 'Việc', width: 90, onCell: (r) => ({ colSpan: r.area ? 6 : 1 }),
      render: (r) => r.area ? <><b>{r.area}</b> <Typography.Text type="secondary">· {r.keys.length} lượt</Typography.Text></> : <KindChip kind={r.kind} /> },
    { title: 'Đơn', width: 100, ...cell(r => <span className="mono">{orderCode(r.order.id)}</span>) },
    { title: 'Khách', width: 160, ellipsis: true, ...cell(r => r.order.receiverName || r.order.customerName) },
    { title: 'Địa chỉ', width: 260, ellipsis: true, ...cell(r => <Typography.Text type="secondary">{r.order.receiverStreet || 'Chưa có địa chỉ'}</Typography.Text>) },
    { title: 'Khách hẹn', width: 210, ...cell(wantCell) },
    { title: 'Ngày & buổi đi', width: 230, ...cell(planCell) }
  ];

  return (
    <Card style={{ height: TRIPS, overflow: 'hidden' }} styles={{ body: { padding: 0 } }}
      title={<Typography.Text strong>Đã chọn {chosen.length}/{needs.length} lượt</Typography.Text>}
      extra={<Space>
        {shippers.length === 0 ? <Typography.Text type="danger">Chưa có nhân viên shipper.</Typography.Text> : (
          <Select aria-label="Shipper" style={{ width: 250 }} value={ship} onChange={setShipperId}
            options={shippers.map(sp => ({ value: sp.id, label: `${sp.name} · đang có ${loadOf(sp.id)} lượt` }))} />
        )}
        <Button type="primary" icon={<Icon name="truck" />} disabled={!chosen.length || !ship || sending} loading={sending} onClick={assign}>
          Phân công{chosen.length ? ` ${chosen.length} lượt` : ''}
        </Button>
      </Space>}>
      <Table rowKey="key" size="small" columns={columns} dataSource={rows} pagination={false}
        scroll={{ x: 1100, y: `calc(${TRIPS} - 96px)` }} locale={{ emptyText: 'Không còn lượt nào chờ phân công.' }}
        onRow={(r) => ({ style: r.area ? { background: '#EEF4FC' } : undefined })} />
    </Card>
  );
}

// Lượt đã phân công trong ngày đang xem: hàng = shipper, cột = buổi
function DispatchBoard({ tasks, allTasks, orders, day, shippers, activeShippers, sessions, load }) {
  const { message } = App.useApp();
  const [cancelingId, setCancelingId] = useState(null);
  const [editingTask, setEditingTask] = useState(null);
  // Lượt của 1 shipper: chưa xong xếp trước, xong rồi xuống cuối
  const mineOf = (id) => tasks.filter(t => t.shipperId === id).sort((a, b) => (a.deliveryStatus === 'DELIVERED') - (b.deliveryStatus === 'DELIVERED'));
  const failed = tasks.filter(t => t.deliveryStatus === 'FAILED').length;

  const cancelTask = async (t) => {
    if (cancelingId) return;
    setCancelingId(t.id);
    try {
      await api.del('/api/delivery-assignments/' + t.id);
      message.success(`Đã hủy phân công đơn ${orderCode(t.orderId)}`);
      await load();
    } catch (e) {
      message.error(e.message);
    } finally {
      setCancelingId(null);
    }
  };

  const columns = [
    { title: 'Shipper', width: 200, fixed: 'left', onCell: () => ({ style: { verticalAlign: 'top' } }), render: (sp) => {
      const mine = mineOf(sp.id);
      return (
        <Flex align="center" gap={10}>
          <NameAvatar name={sp.name} />
          <div><Typography.Text strong>{sp.name}</Typography.Text><br />
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>{mine.length} lượt · {mine.filter(t => t.deliveryStatus === 'DELIVERED').length} xong</Typography.Text></div>
        </Flex>
      );
    } },
    ...sessions.map(s => ({
      key: s.id, width: 240,
      title: <Flex align="center" gap={8}><b>{s.name}</b><Typography.Text type="secondary" style={{ fontSize: 12 }}>{hhmm(s.startTime)}–{hhmm(s.endTime)}</Typography.Text>{!s.isActive && <Tag>Tạm ngưng</Tag>}</Flex>,
      onCell: () => ({ style: { verticalAlign: 'top' } }),
      render: (sp) => {
        const cell = mineOf(sp.id).filter(t => t.sessionId === s.id);
        return (
          <Flex vertical gap={6}>
            {cell.length === 0 ? <Typography.Text type="secondary" style={{ fontSize: 12 }}>Trống</Typography.Text>
              : cell.map(t => <TaskCard key={t.id} t={t} onEdit={setEditingTask} onCancel={cancelTask} canceling={cancelingId === t.id} />)}
          </Flex>
        );
      }
    }))
  ];

  return (
    <>
      <Card style={{ height: TRIPS, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
        styles={{ body: { padding: 0, flex: 1, minHeight: 0, overflowY: 'auto' } }}
        title={<Typography.Text strong>Lượt ngày {dayjs(day).format('DD/MM')}</Typography.Text>}
        extra={failed > 0 && <Tag color="error">Lấy/giao hụt {failed}</Tag>}>
        <Table rowKey="id" size="small" columns={columns} dataSource={shippers} pagination={false}
          scroll={{ x: 200 + sessions.length * 240 }} locale={{ emptyText: 'Chưa có shipper nào.' }} />
      </Card>
      {editingTask && (
        <EditAssignmentModal
          task={editingTask}
          order={orders.find(o => o.id === editingTask.orderId)}
          allTasks={allTasks}
          shippers={activeShippers}
          sessions={sessions}
          onClose={() => setEditingTask(null)}
          onSaved={async () => { setEditingTask(null); await load(); }}
        />
      )}
    </>
  );
}

// Hộp thoại đổi lịch / đổi shipper cho lượt đã phân công (ASSIGNED)
function EditAssignmentModal({ task, order, allTasks, shippers, sessions, onClose, onSaved }) {
  const { message } = App.useApp();
  const [saving, setSaving] = useState(false);
  const [date, setDate] = useState(task.expectedDeliveryDate || TODAY);
  const [sessionId, setSessionId] = useState(task.sessionId);
  const [shipperId, setShipperId] = useState(task.shipperId);
  const [confirmed, setConfirmed] = useState(false);

  const allSorted = [...sessions].sort((a, b) => a.startTime.localeCompare(b.startTime));
  const active = allSorted.filter(s => s.isActive);
  const sesOf = (id) => active.find(s => s.id === id);
  const ended = (d, id) => d === TODAY && sesOf(id) && hhmm(sesOf(id).endTime) <= nowHM();
  const loadOf = (id) => allTasks.filter(t => t.shipperId === id && (t.deliveryStatus === 'ASSIGNED' || t.deliveryStatus === 'DELIVERING')).length;

  const isPickup = task.assignmentType === 'PICKUP';
  const scheduleChanged = date !== task.expectedDeliveryDate || sessionId !== task.sessionId;
  const pushedReturn = isPickup ? calcPushedReturn(order, date, sessionId, sessions) : null;

  const [returnDate, setReturnDate] = useState(null);
  const [returnSessionId, setReturnSessionId] = useState(null);

  useEffect(() => {
    if (pushedReturn) {
      setReturnDate(pushedReturn.date);
      setReturnSessionId(pushedReturn.session.id);
    } else {
      setReturnDate(null);
      setReturnSessionId(null);
    }
  }, [pushedReturn?.date, pushedReturn?.session?.id]);

  const toDays = (d) => Math.round(new Date(d + 'T00:00:00Z').getTime() / 86400000);
  const pickupIdx = allSorted.length && sessionId ? toDays(date) * allSorted.length + allSorted.findIndex(s => s.id === sessionId) : -1;
  const isReturnSlotInvalid = (d, sid) => {
    if (pickupIdx < 0 || !d) return false;
    const pos = allSorted.findIndex(s => s.id === sid);
    if (pos < 0) return true;
    return toDays(d) * allSorted.length + pos - pickupIdx < MIN_GAP;
  };
  const maxReturnDay = pushedReturn && pushedReturn.date > dayjs(TODAY).add(3, 'day').format('YYYY-MM-DD')
    ? dayjs(pushedReturn.date)
    : dayjs(TODAY).add(3, 'day');

  const handleReturnDateChange = (d) => {
    if (!d) return;
    const nextDate = d.format('YYYY-MM-DD');
    setReturnDate(nextDate);
    if (isReturnSlotInvalid(nextDate, returnSessionId)) {
      const firstValid = active.find(s => !isReturnSlotInvalid(nextDate, s.id));
      if (firstValid) setReturnSessionId(firstValid.id);
    }
  };

  const needConfirm = scheduleChanged || !!pushedReturn;

  const submit = async () => {
    if (saving) return;
    if (!date || !sessionId || !shipperId) {
      message.error('Chọn đủ ngày, buổi và shipper');
      return;
    }
    if (pushedReturn && (!returnDate || !returnSessionId || isReturnSlotInvalid(returnDate, returnSessionId))) {
      message.error(`Chọn ngày và buổi giao mới cách buổi lấy ít nhất ${MIN_GAP} buổi`);
      return;
    }
    if (needConfirm && !confirmed) {
      message.warning('Hãy tích xác nhận đã gọi khách trước khi đổi lịch');
      return;
    }
    setSaving(true);
    try {
      await api.put(`/api/delivery-assignments/${task.id}`, {
        expectedDeliveryDate: date,
        deliverySessionId: sessionId,
        deliveryStaffId: shipperId,
        confirmedWithCustomer: confirmed,
        ...(pushedReturn ? { newReturnDate: returnDate, newReturnSessionId: returnSessionId } : {})
      });
      message.success(`Đã cập nhật lịch ${isPickup ? 'lấy đồ' : 'giao đồ'} đơn ${orderCode(task.orderId)}`);
      onSaved();
    } catch (e) {
      message.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open title={`Đổi lịch ${isPickup ? 'lấy đồ' : 'giao đồ'} · ${orderCode(task.orderId)}`}
      okText="Lưu thay đổi" cancelText="Đóng" confirmLoading={saving}
      okButtonProps={{ disabled: needConfirm && !confirmed }}
      onCancel={onClose} onOk={submit} destroyOnHidden>
      <Flex vertical gap={12}>
        <Typography.Text type="secondary">
          Khách: <b>{task.receiverName || task.customerName}</b> · {task.receiverAddress}
        </Typography.Text>
        <Flex gap={10}>
          <div style={{ flex: 1 }}>
            <div style={{ marginBottom: 4, fontSize: 13 }}>Ngày đi</div>
            <DatePicker format="DD/MM/YYYY" allowClear={false} style={{ width: '100%' }}
              value={dayjs(date)}
              disabledDate={d => d.isBefore(dayjs(TODAY), 'day') || d.isAfter(dayjs(TODAY).add(3, 'day'), 'day')}
              onChange={d => { if (d) setDate(d.format('YYYY-MM-DD')); }} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ marginBottom: 4, fontSize: 13 }}>Buổi đi</div>
            <Select style={{ width: '100%' }} value={sessionId} onChange={setSessionId}
              options={active.map(s => ({
                value: s.id,
                label: `${s.name} (${hhmm(s.startTime)}–${hhmm(s.endTime)})`,
                disabled: ended(date, s.id)
              }))} />
          </div>
        </Flex>
        <div>
          <div style={{ marginBottom: 4, fontSize: 13 }}>Shipper phụ trách</div>
          <Select style={{ width: '100%' }} value={shipperId} onChange={setShipperId}
            options={shippers.map(sp => ({ value: sp.id, label: `${sp.name} · đang có ${loadOf(sp.id)} lượt` }))} />
        </div>
        {pushedReturn && (
          <div style={{ padding: '10px 12px', borderRadius: 8, background: '#fff7e6', border: '1px solid #ffd591', fontSize: 13 }}>
            <div style={{ marginBottom: 8 }}>
              Đổi lịch lấy sang <b>{slotText(date, shortSession(sesOf(sessionId)?.name))}</b> không đủ {MIN_GAP} buổi giặt trước hẹn giao cũ ({slotText(order.returnDate, shortSession(order.returnSessionName))}).
              Đã gợi ý lịch giao sớm nhất, bạn có thể chọn lại theo ý khách:
            </div>
            <Flex gap={10}>
              <div style={{ flex: 1 }}>
                <div style={{ marginBottom: 4, fontSize: 12.5 }}>Ngày giao mới</div>
                <DatePicker format="DD/MM/YYYY" allowClear={false} style={{ width: '100%' }}
                  value={returnDate ? dayjs(returnDate) : dayjs(pushedReturn.date)}
                  disabledDate={d => d.isBefore(dayjs(pushedReturn.date), 'day') || d.isAfter(maxReturnDay, 'day')}
                  onChange={handleReturnDateChange} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ marginBottom: 4, fontSize: 12.5 }}>Buổi giao mới</div>
                <Select style={{ width: '100%' }} value={returnSessionId} onChange={setReturnSessionId}
                  options={active.map(s => ({
                    value: s.id,
                    label: `${s.name} (${hhmm(s.startTime)}–${hhmm(s.endTime)})`,
                    disabled: isReturnSlotInvalid(returnDate || pushedReturn.date, s.id)
                  }))} />
              </div>
            </Flex>
          </div>
        )}
        {needConfirm && (
          <Checkbox checked={confirmed} onChange={e => setConfirmed(e.target.checked)}>
            Đã gọi xác nhận đổi lịch với khách (lịch trên đơn hàng sẽ cập nhật theo thực tế)
          </Checkbox>
        )}
      </Flex>
    </Modal>
  );
}

// 1 lượt đã phân công, gọn 2 dòng (viền trái theo loại, đỏ khi thất bại)
function TaskCard({ t, onEdit, onCancel, canceling }) {
  const { token } = theme.useToken();
  const failed = t.deliveryStatus === 'FAILED';
  const isReturn = t.assignmentType === 'RETURN';
  const paid = isReturn && t.paymentReceived;
  const money = isReturn && !paid && t.totalPrice ? ' · thu ' + vnd(t.totalPrice) : '';
  const edge = failed ? token.colorError : t.assignmentType === 'PICKUP' ? token.colorPrimary : token.colorSuccess;
  return (
    <div title={failed ? 'Không thành: đơn chờ phân lại; giao hụt 2 lần thì khách tự tới quầy' : undefined}
      style={{ padding: '6px 8px', borderRadius: 8, border: `1px solid ${token.colorBorderSecondary}`, borderLeft: `3px solid ${edge}`, opacity: t.deliveryStatus === 'DELIVERED' ? 0.6 : 1 }}>
      <Flex align="center" gap={6}>
        <KindChip kind={t.assignmentType} />
        <span className="mono" style={{ fontSize: 12 }}>{orderCode(t.orderId)}</span>
        <span style={{ marginLeft: 'auto' }}><StatusChip type="delivery" status={t.deliveryStatus} /></span>
      </Flex>
      <Typography.Text type="secondary" ellipsis style={{ fontSize: 12, display: 'block', marginTop: 4 }}>
        <Typography.Text strong style={{ fontSize: 12 }}>{t.receiverName || t.customerName}</Typography.Text> · {t.receiverAddress}{money}
      </Typography.Text>
      {paid && (
        <div style={{ marginTop: 4 }}>
          <Tag color="success" style={{ marginInlineEnd: 0 }}>Đã thanh toán</Tag>
        </div>
      )}
      {t.deliveryStatus === 'ASSIGNED' && (onEdit || onCancel) && (
        <Flex justify="flex-end" gap={4} style={{ marginTop: 6 }}>
          {onEdit && (
            <Button size="small" type="link" onClick={() => onEdit(t)} style={{ padding: '0 4px', height: 22, fontSize: 12 }}>
              Đổi lịch
            </Button>
          )}
          {onCancel && (
            <Popconfirm
              title={`Hủy phân công đơn ${orderCode(t.orderId)}?`}
              description="Đơn sẽ quay lại danh sách chưa phân công để phân cho shipper khác."
              okText="Hủy phân công"
              cancelText="Đóng"
              okButtonProps={{ danger: true }}
              onConfirm={() => onCancel(t)}>
              <Button size="small" danger type="text" loading={canceling} style={{ padding: '0 4px', height: 22, fontSize: 12 }}>
                Hủy phân công
              </Button>
            </Popconfirm>
          )}
        </Flex>
      )}
    </div>
  );
}

const KindChip = ({ kind }) => kind === 'PICKUP' ? <Tag color="blue" style={{ marginInlineEnd: 0 }}>Lấy đồ</Tag> : <Tag color="green" style={{ marginInlineEnd: 0 }}>Giao đồ</Tag>;

// Nút Tạm ngưng / Dùng lại có hỏi lại
function ToggleButton({ on, title, description, onConfirm }) {
  return (
    <Popconfirm title={title} description={on && description} onConfirm={onConfirm}>
      <Button size="small">{on ? 'Tạm ngưng' : 'Dùng lại'}</Button>
    </Popconfirm>
  );
}

// Khung bảng của tab Khu vực / Buổi giao
const ListCard = ({ rows, columns, empty }) => (
  <Card style={{ height: FULL, overflow: 'hidden' }} styles={{ body: { padding: 0 } }}>
    <Table rowKey="id" size="middle" columns={columns} dataSource={rows} pagination={false} scroll={{ x: 'max-content', y: TABLE_Y }}
      locale={{ emptyText: empty }} onRow={(r) => ({ style: { opacity: r.isActive ? 1 : 0.55 } })} />
  </Card>
);

/* ---------- Tab 2: khu vực & phí ---------- */
function Areas({ areas, onEdit, toggle, remove }) {
  return <ListCard rows={areas} empty="Chưa có khu vực nào." columns={[
    { title: 'Khu vực', dataIndex: 'name', render: (n) => <Typography.Text strong>{n}</Typography.Text> },
    { title: 'Phí mỗi lượt', dataIndex: 'feePerTurn', width: 160, align: 'right', render: vnd },
    { title: 'Trạng thái', dataIndex: 'isActive', width: 140, render: onOff },
    { align: 'right', width: 240, render: (a) => (
      <Space>
        <Button size="small" onClick={() => onEdit(a)}>Sửa</Button>
        <ToggleButton on={a.isActive} title={a.isActive ? `Tạm ngưng khu vực "${a.name}"?` : `Dùng lại khu vực "${a.name}"?`}
          description="Khách sẽ không chọn được khu vực này; đơn đã đặt giữ phí cũ." onConfirm={() => toggle('/api/delivery-areas/' + a.id)} />
        {/* Xoá hẳn: chỉ được khi chưa có đơn / lượt giao nào dùng khu vực này (máy chủ báo lỗi nếu đã dùng) */}
        <Popconfirm title={`Xoá khu vực "${a.name}"?`} description="Đã có đơn dùng khu vực này thì không xoá được, hãy tạm ngưng." okText="Xoá" okButtonProps={{ danger: true }} onConfirm={() => remove(a)}>
          <Button size="small" danger>Xoá</Button>
        </Popconfirm>
      </Space>
    ) }
  ]} />;
}

// Hộp thoại thêm / sửa khu vực (area.id có = sửa)
function AreaModal({ area, onClose, onSaved }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  const save = async ({ name, feePerTurn }) => {
    if (saving) return;
    setSaving(true);
    const body = { name: name.trim(), feePerTurn };
    try {
      if (area.id) await api.put('/api/delivery-areas/' + area.id, body);
      else await api.post('/api/delivery-areas', { ...body, isActive: true });
      onSaved(area.id ? 'Đã lưu ' + body.name : 'Đã thêm khu vực');
    } catch (e) { message.error(e.message); }
    finally { setSaving(false); }
  };

  return (
    <Modal open title={area.id ? 'Sửa khu vực' : 'Thêm khu vực'} okText="Lưu" cancelText="Hủy" confirmLoading={saving} onCancel={onClose} onOk={() => form.submit()} destroyOnHidden>
      <Form form={form} layout="vertical" onFinish={save} requiredMark={false} initialValues={{ name: area.name, feePerTurn: area.feePerTurn }}>
        <Form.Item name="name" label="Tên khu vực" rules={[{ required: true, whitespace: true, message: 'Nhập tên khu vực' }]}>
          <Input maxLength={255} placeholder="VD Phường 5, Gò Vấp" />
        </Form.Item>
        <Form.Item name="feePerTurn" label="Phí mỗi lượt" rules={[{ required: true, type: 'number', min: 0, message: 'Phí mỗi lượt không được âm' }]} extra="Tính cho mỗi chiều tận nhà (shipper lấy hoặc shipper giao). Đơn đã đặt giữ phí cũ." style={{ marginBottom: 0 }}>
          <MoneyInput />
        </Form.Item>
      </Form>
    </Modal>
  );
}

/* ---------- Tab 3: buổi giao ---------- */
function Slots({ sessions, tasks, onEdit, toggle }) {
  return <ListCard rows={sessions} empty="Chưa có buổi giao nào." columns={[
    { title: 'Buổi', dataIndex: 'name', render: (n) => <Typography.Text strong>{n}</Typography.Text> },
    { title: 'Giờ', width: 160, render: (s) => `${hhmm(s.startTime)} – ${hhmm(s.endTime)}` },
    { title: 'Lượt hôm nay', width: 140, align: 'right', render: (s) => tasks.filter(t => t.sessionId === s.id && t.expectedDeliveryDate === TODAY).length },
    { title: 'Trạng thái', dataIndex: 'isActive', width: 140, render: onOff },
    { align: 'right', width: 180, render: (s) => (
      <Space>
        <Button size="small" onClick={() => onEdit(s)}>Sửa</Button>
        <ToggleButton on={s.isActive} title={s.isActive ? `Tạm ngưng buổi "${s.name}"?` : `Dùng lại buổi "${s.name}"?`}
          description="Khách sẽ không chọn được buổi này; lượt đã hẹn vẫn giữ nguyên." onConfirm={() => toggle('/api/delivery-sessions/' + s.id)} />
      </Space>
    ) }
  ]} />;
}

// Hộp thoại sửa giờ của một buổi
function SlotModal({ slot, onClose, onSaved }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const toTime = (t) => (t ? dayjs(`2000-01-01T${hhmm(t)}`) : null);
  // Giờ không đổi thì gửi lại đúng giá trị cũ
  const keep = (v, old) => { const s = v ? v.format('HH:mm') : ''; return !s || s === hhmm(old) ? old : s; };

  const save = async ({ start, end }) => {
    if (saving) return;
    if (start && end && !start.isBefore(end)) {
      message.error('Giờ bắt đầu phải trước giờ kết thúc buổi');
      return;
    }
    setSaving(true);
    try {
      await api.put('/api/delivery-sessions/' + slot.id, {
        startTime: keep(start, slot.startTime), endTime: keep(end, slot.endTime)
      });
      onSaved('Đã lưu buổi ' + slot.name);
    } catch (e) { message.error(e.message); }
    finally { setSaving(false); }
  };

  return (
    <Modal open title={'Sửa buổi ' + slot.name} okText="Lưu" cancelText="Hủy" confirmLoading={saving} onCancel={onClose} onOk={() => form.submit()} destroyOnHidden>
      <Form form={form} layout="vertical" onFinish={save} initialValues={{ start: toTime(slot.startTime), end: toTime(slot.endTime) }}>
        <Flex gap={12}>
          <Form.Item name="start" label="Giờ bắt đầu" style={{ flex: 1, marginBottom: 0 }}><TimePicker format="HH:mm" allowClear={false} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="end" label="Giờ kết thúc" style={{ flex: 1, marginBottom: 0 }}><TimePicker format="HH:mm" allowClear={false} style={{ width: '100%' }} /></Form.Item>
        </Flex>
      </Form>
    </Modal>
  );
}
