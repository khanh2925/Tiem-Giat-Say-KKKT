import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar, Button, Card, DatePicker, Divider, Flex, Modal, Select, Table, Tag, Typography } from 'antd';
import StatusChip from '../../components/common/StatusChip';
import Icon from '../../components/common/Icon';
import { PageHeader, Tabs, SearchBox, ErrorBox, NameAvatar, FULL_H } from '../../components/common/ui';
import { api } from '../../services/api';
import { useAuth, useBase } from '../../context/AuthContext';
import { ORDER_STATUS, ORDER_STATUS_KEYS, ROLE_LABEL, PROMO_STATE, promoStateOf } from '../../constants/status';
import { vnd, orderCode, dateTime, date, receivedInRange, unit, shipText, qtyText } from '../../utils/format';
import { inHoaDon } from '../../utils/hoaDon';

// Bỏ dấu, viết thường, bỏ khoảng trắng/gạch để "dh0004" khớp "DH-0004", "binh" khớp "Bình"
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[\s-]/g, '');
const sub = (text) => <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>{text}</Typography.Text>;

// Người lấy / giao đồ theo bảng phân công: lượt đã xong ghi tên người thực tế đi; chưa xong ghi kèm tình trạng lượt.
// Không có lượt nào: chiều tận nhà thì "Chưa phân", còn lại là khách tự mang tới / tự tới quầy lấy
const TRIP = { ASSIGNED: 'đã phân, chưa đi', DELIVERING: 'đang đi', FAILED: 'đi hụt' };
const leg = (shipper, trip, atHome, cancelled) => trip
  ? <>{shipper || '—'}{TRIP[trip] && <><br />{sub(TRIP[trip])}</>}</>
  : sub(cancelled ? '—' : atHome ? 'Chưa phân' : 'Tại quầy');

// Chi tiết đơn cho quản lý (chỉ xem), trình bày như tờ hóa đơn: thông tin đơn, các món, tiền, thanh toán
const line = (left, right, strong) => <Flex justify="space-between" gap={12}><Typography.Text strong={strong}>{left}</Typography.Text><Typography.Text strong={strong}>{right}</Typography.Text></Flex>;
function ChiTietDonModal({ order: o, onClose }) {
  const [payment, setPayment] = useState();
  useEffect(() => { setPayment(undefined); if (o) api.get(`/api/payments/order/${o.id}`).then(setPayment).catch(() => setPayment(null)); }, [o]);
  if (!o) return null;
  const cancelled = o.status === 'CANCELLED';
  return (
    <Modal open onCancel={onClose} width={460} centered
      title={<Flex align="center" gap={10}>Chi tiết đơn <span className="mono">{orderCode(o.id)}</span><StatusChip status={o.status} /></Flex>}
      footer={[payment && <Button key="in" icon={<Icon name="printer" size={14} />} onClick={() => inHoaDon(o, payment)}>In hóa đơn</Button>,
        <Button key="dong" type="primary" onClick={onClose}>Đóng</Button>]}>
      <Flex vertical gap={4}>
        {line('Khách', <>{o.customerName} · {o.customerPhone}</>)}
        {line('Ngày nhận đồ', dateTime(o.receivedDate) || '—')}
        {line('NV tiếp nhận', o.receivingStaffName || sub('Chưa nhận đồ'))}
        {line('Giao nhận', shipText(o))}
        {line('Người lấy', leg(o.pickupShipper, o.pickupTrip, o.isPickup, cancelled))}
        {line('Người giao', leg(o.returnShipper, o.returnTrip, o.isDelivery, cancelled))}
      </Flex>
      <Divider dashed style={{ margin: '12px 0' }} />
      <Flex vertical gap={8}>
        {o.items.map((i, k) => <Flex key={k} justify="space-between" gap={12}>
          <div><b>{i.serviceName}</b><br />{sub(`${qtyText(i.quantity, i.unit)} × ${vnd(i.unitPrice)}`)}</div>
          <span>{vnd(i.subtotal)}</span>
        </Flex>)}
      </Flex>
      <Divider dashed style={{ margin: '12px 0' }} />
      <Flex vertical gap={4}>
        {o.shippingFee > 0 && line('Phí giao nhận', vnd(o.shippingFee))}
        {o.discountAmount > 0 && line(`Khuyến mãi ${o.promotionName || ''}`, '−' + vnd(o.discountAmount))}
        {line('Tổng tiền', <span style={{ fontSize: 18 }}>{vnd(o.totalPrice)}</span>, true)}
      </Flex>
      <Divider dashed style={{ margin: '12px 0' }} />
      {payment === undefined ? sub('Đang tải thanh toán…') : payment
        ? <Flex vertical gap={4}>{line('Đã thu', vnd(payment.amount))}{line('Hình thức', payment.paymentMethodName)}{line('Thời gian thu', dateTime(payment.paymentDate))}</Flex>
        : <Tag color={cancelled ? 'default' : 'warning'} bordered={false}>{cancelled ? 'Đơn đã hủy' : 'Chưa thu tiền'}</Tag>}
    </Modal>
  );
}

// Tra cứu chung (backend chưa có API tìm chung nên tải về rồi lọc ở trình duyệt), mỗi vai trò tra phần việc của mình:
// nhân viên quầy: đơn, khách, dịch vụ, khuyến mãi đang chạy; quản lý: đơn (chỉ xem, không xử lý), nhân viên, dịch vụ, khuyến mãi
export default function TraCuu() {
  const base = useBase();   // '/admin' hoặc '/employee'
  const { user } = useAuth();
  const isAdmin = user?.roleName === 'ADMIN';
  const navigate = useNavigate();
  const [data, setData] = useState(null); // nhân viên quầy { orders, customers, services }; quản lý { orders, employees, services, promotions }
  const [error, setError] = useState('');
  const [keyword, setKeyword] = useState('');
  const [tab, setTab] = useState('orders');
  const [status, setStatus] = useState('ALL');
  const [receivedRange, setReceivedRange] = useState(null);
  const [viewing, setViewing] = useState(null);   // đơn quản lý đang xem chi tiết

  const load = () => (isAdmin
    ? Promise.all([api.get('/api/orders'), api.get('/api/employees'), api.get('/api/services'), api.get('/api/promotions')])
        .then(([orders, employees, services, promotions]) => { setData({ orders: orders.sort((a, b) => b.id - a.id), customers: [], employees, services, promotions }); setError(''); })
    // Nhân viên quầy xem khuyến mãi đang chạy (để báo khách tại quầy); danh sách đầy đủ chỉ quản lý xem
    : Promise.all([api.get('/api/orders'), api.get('/api/customers'), api.get('/api/services'), api.get('/api/promotions/active')])
        .then(([orders, customers, services, promotions]) => { setData({ orders: orders.sort((a, b) => b.id - a.id), customers, services, employees: [], promotions }); setError(''); }))
    .catch(e => { setError(e.message); return false; });
  useEffect(() => { load(); }, []);

  const q = norm(keyword);
  const hit = (text) => !q || norm(text).includes(q);
  const from = receivedRange?.[0]?.format('YYYY-MM-DD');
  const to = receivedRange?.[1]?.format('YYYY-MM-DD');

  const orders = data ? data.orders.filter(o =>
    receivedInRange(o.receivedDate, from, to) && (status === 'ALL' || o.status === status) &&
    hit(orderCode(o.id) + o.customerName + o.customerPhone + o.items.map(i => i.serviceName).join(' ') + (o.receivingStaffName || '') + (o.pickupShipper || '') + (o.returnShipper || ''))) : [];
  const customers = data ? data.customers.filter(c => hit(c.name + c.phoneNumber + c.email)) : [];
  const services = data ? data.services.filter(s => hit(s.name + s.categoryName)) : [];
  const employees = data ? data.employees.filter(e => hit(e.name + e.phoneNumber + e.email + ROLE_LABEL[e.roleName])) : [];
  const promotions = data ? data.promotions.filter(p => hit(p.name)) : [];
  const rows = { orders, customers, services, employees, promotions };

  // Bấm 1 khách: chuyển sang tab đơn, lọc theo SĐT của khách đó
  const showOrdersOf = (c) => { setKeyword(c.phoneNumber); setStatus('ALL'); setReceivedRange(null); setTab('orders'); };
  const openOrder = (id) => navigate(`${base}/don-hang/${id}`);

  const tabs = (isAdmin ? [['orders', 'Đơn hàng'], ['employees', 'Nhân viên'], ['services', 'Dịch vụ'], ['promotions', 'Khuyến mãi']] : [['orders', 'Đơn hàng'], ['customers', 'Khách hàng'], ['services', 'Dịch vụ'], ['promotions', 'Khuyến mãi']])
    .map(([key, label]) => ({ key, label, count: rows[key].length }));

  // Cột của từng bảng
  const columns = {
    orders: [
      { title: 'Mã đơn', width: 110, render: (o) => <span className="mono">{orderCode(o.id)}</span> },
      { title: 'Khách', width: 200, render: (o) => <><b>{o.customerName}</b><br />{sub(o.customerPhone)}</> },
      { title: 'Đồ', render: (o) => <Typography.Text type="secondary" ellipsis>{o.items.map(i => i.serviceName).join(', ')}</Typography.Text> },
      { title: 'Ngày nhận', width: 150, render: (o) => dateTime(o.receivedDate) || '—' },
      isAdmin && { title: 'Người lấy', width: 150, render: (o) => leg(o.pickupShipper, o.pickupTrip, o.isPickup, o.status === 'CANCELLED') },
      isAdmin && { title: 'Người giao', width: 150, render: (o) => leg(o.returnShipper, o.returnTrip, o.isDelivery, o.status === 'CANCELLED') },
      { title: 'Tổng', align: 'right', width: 120, render: (o) => <b>{vnd(o.totalPrice)}</b> },
      { title: 'Trạng thái', width: 180, render: (o) => <StatusChip status={o.status} /> },
      // Xử lý đơn là việc của nhân viên quầy: quản lý chỉ tra cứu, không mở màn xử lý
      !isAdmin && { align: 'right', width: 110, render: (o) => <Button size="small" onClick={e => { e.stopPropagation(); openOrder(o.id); }}>Mở đơn</Button> }
    ].filter(Boolean),
    customers: [
      { title: 'Khách hàng', render: (c) => <Flex align="center" gap={10}><NameAvatar name={c.name} /><b>{c.name}</b></Flex> },
      { title: 'SĐT', dataIndex: 'phoneNumber', width: 140 },
      { title: 'Email', dataIndex: 'email', render: (e) => <Typography.Text type="secondary">{e}</Typography.Text> },
      { title: 'Số đơn', align: 'right', width: 90, render: (c) => data.orders.filter(o => o.customerId === c.id).length },
      { title: 'Đơn gần nhất', width: 130, render: (c) => { const last = data.orders.find(o => o.customerId === c.id); return <span className="mono">{last ? orderCode(last.id) : '—'}</span>; } },
      { align: 'right', width: 170, render: (c) => <Button size="small" onClick={() => showOrdersOf(c)}>Xem đơn của khách</Button> }
    ],
    employees: [
      { title: 'Nhân viên', render: (e) => <Flex align="center" gap={10}><NameAvatar name={e.name} /><b>{e.name}</b></Flex> },
      { title: 'Vai trò', width: 130, render: (e) => ROLE_LABEL[e.roleName] || e.roleName },
      { title: 'SĐT', dataIndex: 'phoneNumber', width: 140 },
      { title: 'Email', dataIndex: 'email', render: (m) => <Typography.Text type="secondary">{m}</Typography.Text> },
      { title: 'Trạng thái', width: 130, render: (e) => e.workStatus === 'INACTIVE' ? <Tag>Đã nghỉ</Tag> : <Tag color="success">Đang làm</Tag> },
      { align: 'right', width: 130, render: () => <Button size="small" onClick={() => navigate(base + '/nhan-vien')}>Xem nhân viên</Button> }
    ],
    promotions: [
      { title: 'Khuyến mãi', render: (p) => <b>{p.name}</b> },
      { title: 'Giảm', align: 'right', width: 90, render: (p) => p.discount + '%' },
      { title: 'Từ kg', align: 'right', width: 90, render: (p) => p.kg || '—' },
      { title: 'Thời gian', width: 220, render: (p) => `${date(p.startDate)} – ${date(p.endDate)}` },
      { title: 'Trạng thái', width: 130, render: (p) => { const [label, color] = PROMO_STATE[promoStateOf(p)]; return <Tag color={color}>{label}</Tag>; } },
      isAdmin && { align: 'right', width: 130, render: () => <Button size="small" onClick={() => navigate(base + '/khuyen-mai')}>Xem khuyến mãi</Button> }
    ].filter(Boolean),
    services: [
      { title: 'Dịch vụ', render: (s) => <Flex align="center" gap={10}><Avatar shape="square" size={40} src={s.imageUrl} icon={<Icon name="shirt" />} /><b>{s.name}</b></Flex> },
      { title: 'Loại', dataIndex: 'categoryName', width: 200 },
      { title: 'Giá', align: 'right', width: 150, render: (s) => `${vnd(s.price)} / ${unit(s.unit)}` },
      // Trang quản lý dịch vụ chỉ dành cho quản lý; nhân viên thì mở trang tạo đơn
      { align: 'right', width: 130, render: () => <Button size="small" onClick={() => navigate(base + (isAdmin ? '/dich-vu' : '/tao-don'))}>{isAdmin ? 'Xem dịch vụ' : 'Tạo đơn'}</Button> }
    ]
  };

  return (
    <div className="page">
      <PageHeader title="Tra cứu" onRefresh={load}>
        <SearchBox value={keyword} onChange={setKeyword} placeholder={isAdmin ? 'Mã đơn, tên khách, nhân viên, dịch vụ, khuyến mãi' : 'Tên khách, SĐT, mã đơn (DH-0004) hoặc tên dịch vụ'} style={{ width: 440 }} />
      </PageHeader>

      <ErrorBox text={error} />

      {/* Tab loại kết quả + lọc trạng thái ở tiêu đề khung */}
      <Card style={{ height: FULL_H, overflow: 'hidden' }} styles={{ body: { padding: 0 } }}
        title={<Flex align="center" gap={10} wrap>
          <Tabs items={tabs} value={tab} onChange={setTab} />
          {tab === 'orders' && <>
            <Select value={status} onChange={setStatus} style={{ width: 200 }} aria-label="Trạng thái"
              options={[{ value: 'ALL', label: 'Mọi trạng thái' }, ...ORDER_STATUS_KEYS.map(k => ({ value: k, label: ORDER_STATUS[k].label }))]} />
            <DatePicker.RangePicker value={receivedRange} onChange={setReceivedRange} format="DD/MM/YYYY" placeholder={['Nhận từ ngày', 'Nhận đến ngày']} />
          </>}
        </Flex>}>
        <Table key={tab} rowKey="id" size="middle" loading={!data && !error} columns={columns[tab]} dataSource={rows[tab]} pagination={false}
          scroll={{ x: isAdmin ? 1300 : 800, y: 'calc(100dvh - 255px)' }}
          locale={{ emptyText: `Không có kết quả${keyword ? ` cho “${keyword}”` : ''}. Thử gõ ngắn hơn${isAdmin ? '.' : ', tìm theo SĐT (0901…) hoặc mã đơn (DH-0004).'}` }}
          onRow={(r) => (tab === 'orders' ? { onClick: () => (isAdmin ? setViewing(r) : openOrder(r.id)), style: { cursor: 'pointer' } } : {})} />
      </Card>
      <ChiTietDonModal order={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}
