import { useEffect, useState } from 'react';
import { App, Button, Card, Checkbox, DatePicker, Flex, Form, Input, Modal, Popconfirm, Select, Space, Table, Tag, TimePicker, Typography, theme } from 'antd';
import dayjs from 'dayjs';
import { api } from '../../services/api';
import { orderCode, vnd, slotText } from '../../utils/format';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { useAuth } from '../../context/AuthContext';
import { PageHeader, Tabs, Loading, MoneyInput, FULL_H, TABLE_Y, NameAvatar } from '../../components/common/ui';

const TODAY = new Date().toLocaleDateString('sv-SE'); // "2026-11-13" theo giờ máy
// Quản lý: thiết lập khu vực, phí, buổi giao. Nhân viên quầy: phân công lượt lấy / giao cho shipper (một phần của Quản lý đơn hàng)
const TABS = [{ key: 'areas', label: 'Khu vực & phí' }, { key: 'slots', label: 'Buổi giao' }];
const TYPES = [['ALL', 'Tất cả'], ['PICKUP', 'Lấy đồ'], ['RETURN', 'Giao đồ']];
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
  const [tasks, setTasks] = useState([]);       // các lượt đã phân công
  const [orders, setOrders] = useState([]);
  const [shippers, setShippers] = useState([]);
  const [areas, setAreas] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editArea, setEditArea] = useState(null); // null = đóng, {} = thêm, area = sửa
  const [editSlot, setEditSlot] = useState(null);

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
      setShippers(e.filter(x => x.roleName === 'SHIPPER' && x.active));
    }).catch(err => message.error(err.message))
      .finally(() => setLoading(false));
  }
  useEffect(() => { load(); }, []);

  // Bật / tắt khu vực hoặc buổi (Popconfirm đã hỏi lại trên nút)
  const toggle = (url) => api.put(url + '/toggle-active').then(load).catch(e => message.error(e.message));
  const done = (msg) => { message.success(msg); setEditArea(null); setEditSlot(null); load(); };

  return (
    <div className="page">
      <PageHeader title="Giao nhận" onRefresh={load}>
        {isAdmin && <Tabs items={TABS} value={tab} onChange={setTab} />}
        {tab === 'areas' && <Button type="primary" icon={<Icon name="plus" />} onClick={() => setEditArea({})}>Thêm khu vực</Button>}
      </PageHeader>

      {loading ? <Loading /> : <>
        {tab === 'trips' && <Trips {...{ tasks, orders, shippers, sessions, load }} />}
        {tab === 'areas' && <Areas areas={areas} onEdit={setEditArea} toggle={toggle} />}
        {tab === 'slots' && <Slots sessions={sessions} tasks={tasks} onEdit={setEditSlot} toggle={toggle} />}
      </>}

      {editArea && <AreaModal area={editArea} onClose={() => setEditArea(null)} onSaved={done} />}
      {editSlot && <SlotModal slot={editSlot} onClose={() => setEditSlot(null)} onSaved={done} />}
    </div>
  );
}

/* ---------- Tab 1: lượt giao nhận ---------- */
function Trips({ tasks, orders, shippers, sessions, load }) {
  const [type, setType] = useState('ALL');
  const [view, setView] = useState('needs');    // tab trong khung: chưa phân công / bảng điều phối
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
  const viewTabs = <Tabs value={view} onChange={setView} items={[
    { key: 'needs', label: 'Chưa phân công', count: byType(needs, type).length },
    { key: 'board', label: 'Bảng điều phối', count: byType(inDay, type).length }
  ]} />;

  return (
    <>
      {/* Lọc loại lượt + ngày */}
      <Flex align="center" gap={12} wrap>
        <Tabs items={typeTabs} value={type} onChange={setType} />
        <span style={{ flex: 1 }} />
        <DatePicker format="DD/MM/YYYY" allowClear={false} value={dayjs(day)} onChange={d => setDay(d ? d.format('YYYY-MM-DD') : TODAY)} aria-label="Ngày" />
        {day !== TODAY && <Button onClick={() => setDay(TODAY)}>Hôm nay</Button>}
      </Flex>

      {/* Một khung, 2 tab ở tiêu đề: việc chờ phân công / lượt đã phân công trong ngày */}
      {view === 'needs'
        ? <NeedsPanel title={viewTabs} needs={byType(needs, type)} {...{ tasks, shippers, sessions, day, load }} />
        : <DispatchBoard title={viewTabs} tasks={byType(inDay, type)} {...{ inDay, shippers, sessions }} />}
    </>
  );
}

// Khối việc chưa phân công (mục 4.3.1): đơn gom theo phường, tick từng đơn hoặc cả phường, chọn shipper rồi phân công một lần
function NeedsPanel({ title, needs, tasks, shippers, sessions, day, load }) {
  const { message } = App.useApp();
  const [pickSession, setPickSession] = useState({}); // buổi đã đổi cho từng lượt
  const [picked, setPicked] = useState([]);           // các lượt đang tick
  const [shipperId, setShipperId] = useState(null);   // null = người đang giữ ít lượt nhất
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

  // Gom theo phường: mỗi phường một dòng tiêu đề, tiếp theo là các lượt của phường đó
  const groups = {};
  needs.forEach(n => (groups[n.order.deliveryAreaName || 'Chưa có khu vực'] ||= []).push(n));
  const rows = Object.entries(groups).flatMap(([area, list]) => [{ key: 'area:' + area, area, keys: list.map(keyOf) }, ...list.map(n => ({ ...n, key: keyOf(n) }))]);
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
      message.success(`Đã phân công ${chosen.length} lượt cho ${shippers.find(sp => sp.id === ship)?.name}`);
    } catch (e) { message.error(e.message); }
    setPicked([]);
    load();
  }

  // Dòng phường chiếm hết các cột còn lại
  const cell = (render) => ({ onCell: (r) => ({ colSpan: r.area ? 0 : 1 }), render: (r) => !r.area && render(r) });
  const columns = [
    { width: 48, align: 'center', render: (r) => r.area
      ? <Checkbox aria-label={'Chọn cả ' + r.area} checked={r.keys.every(k => picked.includes(k))} indeterminate={r.keys.some(k => picked.includes(k)) && !r.keys.every(k => picked.includes(k))} onChange={e => tick(r.keys, e.target.checked)} />
      : <Checkbox aria-label={'Chọn ' + orderCode(r.order.id)} checked={picked.includes(r.key)} onChange={e => tick([r.key], e.target.checked)} /> },
    { title: 'Việc', width: 100, onCell: (r) => ({ colSpan: r.area ? 6 : 1 }),
      render: (r) => r.area ? <><b>{r.area}</b> <Typography.Text type="secondary">· {r.keys.length} lượt</Typography.Text></> : <KindChip kind={r.kind} /> },
    { title: 'Đơn', width: 100, ...cell(r => <span className="mono">{orderCode(r.order.id)}</span>) },
    { title: 'Khách', width: 170, ...cell(r => r.order.receiverName || r.order.customerName) },
    { title: 'Địa chỉ', ...cell(r => <Typography.Text type="secondary">{r.order.receiverStreet || 'Chưa có địa chỉ'}</Typography.Text>) },
    { title: 'Khách hẹn', width: 120, ...cell(({ order: o, kind }) => (kind === 'PICKUP' ? o.pickupDate : o.returnDate)
      ? (kind === 'PICKUP' ? slotText(o.pickupDate, shortSession(o.pickupSessionName)) : slotText(o.returnDate, shortSession(o.returnSessionName)))
      : <Typography.Text type="secondary">Chưa hẹn</Typography.Text>) },
    // Ô chọn chỉ hiện tên buổi; giờ của buổi hiện trong danh sách thả xuống
    { title: 'Buổi đi', width: 130, ...cell(r => (
      <Select size="small" aria-label="Buổi đi" style={{ width: '100%' }} value={pickSession[r.key] || wantSession(r)}
        onChange={v => setPickSession({ ...pickSession, [r.key]: v })} popupMatchSelectWidth={false}
        options={activeSessions.map(s => ({ value: s.id, label: s.name, time: `${hhmm(s.startTime)}–${hhmm(s.endTime)}` }))}
        optionRender={o => <Flex gap={8} justify="space-between">{o.label}<Typography.Text type="secondary">{o.data.time}</Typography.Text></Flex>} />
    )) }
  ];

  return (
    <Card title={title} style={{ height: TRIPS, overflow: 'hidden' }} styles={{ body: { padding: 0 } }}
      extra={<Space>
        {shippers.length === 0 ? <Typography.Text type="danger">Chưa có nhân viên shipper.</Typography.Text> : (
          <Select aria-label="Shipper" style={{ width: 240 }} value={ship} onChange={setShipperId}
            options={shippers.map(sp => ({ value: sp.id, label: `${sp.name} · giữ ${loadOf(sp.id)} lượt` }))} />
        )}
        <Button type="primary" icon={<Icon name="truck" />} disabled={!chosen.length || !ship} onClick={assign}>
          Phân công{chosen.length ? ` ${chosen.length} lượt` : ''}
        </Button>
      </Space>}>
      <Table rowKey="key" size="small" columns={columns} dataSource={rows} pagination={false}
        scroll={{ y: `calc(${TRIPS} - 96px)` }} locale={{ emptyText: 'Không còn lượt nào chờ phân công.' }}
        onRow={(r) => ({ style: r.area ? { background: '#EEF4FC' } : undefined })} />
    </Card>
  );
}

// Bảng điều phối: hàng = shipper, cột = buổi
function DispatchBoard({ title, tasks, inDay, shippers, sessions }) {
  // Lượt của 1 shipper: chưa xong xếp trước, xong rồi xuống cuối
  const mineOf = (id) => tasks.filter(t => t.shipperId === id).sort((a, b) => (a.deliveryStatus === 'DELIVERED') - (b.deliveryStatus === 'DELIVERED'));
  const failed = inDay.filter(t => t.deliveryStatus === 'FAILED').length;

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
            {cell.length === 0 ? <Typography.Text type="secondary" style={{ fontSize: 12 }}>Trống</Typography.Text> : cell.map(t => <TaskCard key={t.id} t={t} />)}
          </Flex>
        );
      }
    }))
  ];

  return (
    // Số lượt lấy / giao đã có ở hàng tab phía trên, ở đây chỉ báo lượt giao không thành
    <Card title={title} style={{ height: TRIPS, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
      styles={{ body: { padding: 0, flex: 1, minHeight: 0, overflowY: 'auto' } }}
      extra={failed > 0 && <Tag color="error">Giao không thành {failed}</Tag>}>
      <Table rowKey="id" size="small" columns={columns} dataSource={shippers} pagination={false}
        scroll={{ x: 200 + sessions.length * 240 }} locale={{ emptyText: 'Chưa có shipper nào.' }} />
    </Card>
  );
}

// 1 lượt đã phân công, gọn 2 dòng (viền trái theo loại, đỏ khi thất bại)
function TaskCard({ t }) {
  const { token } = theme.useToken();
  const failed = t.deliveryStatus === 'FAILED';
  const money = t.assignmentType === 'RETURN' && t.totalPrice ? ' · thu ' + vnd(t.totalPrice) : '';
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
    <Table rowKey="id" size="middle" columns={columns} dataSource={rows} pagination={false} scroll={{ y: TABLE_Y }}
      locale={{ emptyText: empty }} onRow={(r) => ({ style: { opacity: r.isActive ? 1 : 0.55 } })} />
  </Card>
);

/* ---------- Tab 2: khu vực & phí ---------- */
function Areas({ areas, onEdit, toggle }) {
  return <ListCard rows={areas} empty="Chưa có khu vực nào." columns={[
    { title: 'Khu vực', dataIndex: 'name', render: (n) => <Typography.Text strong>{n}</Typography.Text> },
    { title: 'Phí mỗi lượt', dataIndex: 'feePerTurn', width: 160, align: 'right', render: vnd },
    { title: 'Trạng thái', dataIndex: 'isActive', width: 140, render: onOff },
    { align: 'right', width: 180, render: (a) => (
      <Space>
        <Button size="small" onClick={() => onEdit(a)}>Sửa</Button>
        <ToggleButton on={a.isActive} title={a.isActive ? `Tạm ngưng khu vực "${a.name}"?` : `Dùng lại khu vực "${a.name}"?`}
          description="Khách sẽ không chọn được khu vực này; đơn đã đặt giữ phí cũ." onConfirm={() => toggle('/api/delivery-areas/' + a.id)} />
      </Space>
    ) }
  ]} />;
}

// Hộp thoại thêm / sửa khu vực (area.id có = sửa)
function AreaModal({ area, onClose, onSaved }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();

  const save = async ({ name, feePerTurn }) => {
    const body = { name: name.trim(), feePerTurn, isActive: area.id ? area.isActive : true };
    try {
      if (area.id) await api.put('/api/delivery-areas/' + area.id, body);
      else await api.post('/api/delivery-areas', body);
      onSaved(area.id ? 'Đã lưu ' + body.name : 'Đã thêm khu vực');
    } catch (e) { message.error(e.message); }
  };

  return (
    <Modal open title={area.id ? 'Sửa khu vực' : 'Thêm khu vực'} okText="Lưu" cancelText="Hủy" onCancel={onClose} onOk={() => form.submit()} destroyOnHidden>
      <Form form={form} layout="vertical" onFinish={save} requiredMark={false} initialValues={{ name: area.name, feePerTurn: area.feePerTurn }}>
        <Form.Item name="name" label="Tên khu vực" rules={[{ required: true, whitespace: true, message: 'Nhập tên khu vực' }]}>
          <Input placeholder="VD Phường 5, Gò Vấp" />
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
  const toTime = (t) => (t ? dayjs(`2000-01-01T${hhmm(t)}`) : null);
  // Giờ không đổi thì gửi lại đúng giá trị cũ
  const keep = (v, old) => { const s = v ? v.format('HH:mm') : ''; return !s || s === hhmm(old) ? old : s; };

  const save = async ({ start, end }) => {
    try {
      // Backend ghi đè isActive nên phải gửi kèm
      await api.put('/api/delivery-sessions/' + slot.id, {
        name: slot.name, startTime: keep(start, slot.startTime), endTime: keep(end, slot.endTime), isActive: slot.isActive
      });
      onSaved('Đã lưu buổi ' + slot.name);
    } catch (e) { message.error(e.message); }
  };

  return (
    <Modal open title={'Sửa buổi ' + slot.name} okText="Lưu" cancelText="Hủy" onCancel={onClose} onOk={() => form.submit()} destroyOnHidden>
      <Form form={form} layout="vertical" onFinish={save} initialValues={{ start: toTime(slot.startTime), end: toTime(slot.endTime) }}>
        <Flex gap={12}>
          <Form.Item name="start" label="Giờ bắt đầu" style={{ flex: 1, marginBottom: 0 }}><TimePicker format="HH:mm" style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="end" label="Giờ kết thúc" style={{ flex: 1, marginBottom: 0 }}><TimePicker format="HH:mm" style={{ width: '100%' }} /></Form.Item>
        </Flex>
      </Form>
    </Modal>
  );
}
