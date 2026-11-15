import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar, Button, Card, Flex, Select, Table, Typography } from 'antd';
import StatusChip from '../../components/common/StatusChip';
import Icon from '../../components/common/Icon';
import { PageHeader, Tabs, SearchBox, ErrorBox, NameAvatar, FULL_H } from '../../components/common/ui';
import { api } from '../../services/api';
import { useAuth, useBase } from '../../context/AuthContext';
import { ORDER_STATUS, ORDER_STATUS_KEYS } from '../../constants/status';
import { vnd, orderCode, dateTime, unit } from '../../utils/format';

const SAMPLES = ['bình', '0901', 'vest', 'DH-0004'];
// Bỏ dấu, viết thường, bỏ khoảng trắng/gạch để "dh0004" khớp "DH-0004", "binh" khớp "Bình"
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[\s-]/g, '');
const sub = (text) => <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>{text}</Typography.Text>;

// Tra cứu chung: đơn, khách, dịch vụ (backend chưa có API tìm chung nên tải về rồi lọc ở trình duyệt)
export default function TraCuu() {
  const base = useBase();   // '/admin' hoặc '/employee'
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null); // { orders, customers, services }
  const [error, setError] = useState('');
  const [keyword, setKeyword] = useState('');
  const [tab, setTab] = useState('orders');
  const [status, setStatus] = useState('ALL');

  const load = () => Promise.all([api.get('/api/orders'), api.get('/api/customers'), api.get('/api/services')])
    .then(([orders, customers, services]) => setData({ orders: orders.sort((a, b) => b.id - a.id), customers, services }))
    .catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  const q = norm(keyword);
  const hit = (text) => !q || norm(text).includes(q);

  const orders = data ? data.orders.filter(o =>
    hit(orderCode(o.id) + o.customerName + o.customerPhone + o.items.map(i => i.serviceName).join(' ')) &&
    (status === 'ALL' || o.status === status)) : [];
  const customers = data ? data.customers.filter(c => hit(c.name + c.phoneNumber + c.email)) : [];
  const services = data ? data.services.filter(s => hit(s.name + s.categoryName)) : [];
  const rows = { orders, customers, services };

  // Bấm 1 khách: chuyển sang tab đơn, lọc theo SĐT của khách đó
  const showOrdersOf = (c) => { setKeyword(c.phoneNumber); setStatus('ALL'); setTab('orders'); };
  const openOrder = (id) => navigate(`${base}/don-hang/${id}`);
  const isAdmin = user?.roleName === 'ADMIN';

  const tabs = [['orders', 'Đơn hàng'], ['customers', 'Khách hàng'], ['services', 'Dịch vụ']]
    .map(([key, label]) => ({ key, label, count: rows[key].length }));

  // Cột của từng bảng
  const columns = {
    orders: [
      { title: 'Mã đơn', width: 110, render: (o) => <span className="mono">{orderCode(o.id)}</span> },
      { title: 'Khách', width: 200, render: (o) => <><b>{o.customerName}</b><br />{sub(o.customerPhone)}</> },
      { title: 'Đồ', render: (o) => <Typography.Text type="secondary" ellipsis>{o.items.map(i => i.serviceName).join(', ')}</Typography.Text> },
      { title: 'Ngày nhận', width: 150, render: (o) => dateTime(o.receivedDate) || '—' },
      { title: 'Tổng', align: 'right', width: 120, render: (o) => <b>{vnd(o.totalPrice)}</b> },
      { title: 'Trạng thái', width: 180, render: (o) => <StatusChip status={o.status} /> },
      { align: 'right', width: 110, render: (o) => <Button size="small" onClick={e => { e.stopPropagation(); openOrder(o.id); }}>Mở đơn</Button> }
    ],
    customers: [
      { title: 'Khách hàng', render: (c) => <Flex align="center" gap={10}><NameAvatar name={c.name} /><b>{c.name}</b></Flex> },
      { title: 'SĐT', dataIndex: 'phoneNumber', width: 140 },
      { title: 'Email', dataIndex: 'email', render: (e) => <Typography.Text type="secondary">{e}</Typography.Text> },
      { title: 'Số đơn', align: 'right', width: 90, render: (c) => data.orders.filter(o => o.customerId === c.id).length },
      { title: 'Đơn gần nhất', width: 130, render: (c) => { const last = data.orders.find(o => o.customerId === c.id); return <span className="mono">{last ? orderCode(last.id) : '—'}</span>; } },
      { align: 'right', width: 170, render: (c) => <Button size="small" onClick={() => showOrdersOf(c)}>Xem đơn của khách</Button> }
    ],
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
        <SearchBox value={keyword} onChange={setKeyword} placeholder="Tên khách, SĐT, mã đơn (DH-0004) hoặc tên dịch vụ" style={{ width: 440 }} />
      </PageHeader>

      <ErrorBox text={error} />

      {/* Tab loại kết quả + lọc trạng thái ở tiêu đề khung; từ khóa thử nhanh ở góc phải */}
      <Card style={{ height: FULL_H, overflow: 'hidden' }} styles={{ body: { padding: 0 } }}
        title={<Flex align="center" gap={10}>
          <Tabs items={tabs} value={tab} onChange={setTab} />
          {tab === 'orders' && (
            <Select value={status} onChange={setStatus} style={{ width: 200 }} aria-label="Trạng thái"
              options={[{ value: 'ALL', label: 'Mọi trạng thái' }, ...ORDER_STATUS_KEYS.map(k => ({ value: k, label: ORDER_STATUS[k].label }))]} />
          )}
        </Flex>}
        extra={<Flex align="center" gap={6}><Typography.Text type="secondary">Thử nhanh:</Typography.Text>{SAMPLES.map(s => <Button key={s} size="small" onClick={() => setKeyword(s)}>{s}</Button>)}</Flex>}>
        <Table key={tab} rowKey="id" size="middle" loading={!data && !error} columns={columns[tab]} dataSource={rows[tab]} pagination={false}
          scroll={{ x: 800, y: 'calc(100dvh - 255px)' }}
          locale={{ emptyText: `Không có kết quả${keyword ? ` cho “${keyword}”` : ''}. Thử gõ ngắn hơn, tìm theo SĐT (0901…) hoặc mã đơn (DH-0004).` }}
          onRow={(r) => (tab === 'orders' ? { onClick: () => openOrder(r.id), style: { cursor: 'pointer' } } : {})} />
      </Card>
    </div>
  );
}
