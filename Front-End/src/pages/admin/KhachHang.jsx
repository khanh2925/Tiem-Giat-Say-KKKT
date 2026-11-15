import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { App, Button, Card, DatePicker, Flex, Form, Input, List, Modal, Popconfirm, Space, Statistic, Table, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { api } from '../../services/api';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { PageHeader, Tabs, SearchBox, Loading, Empty, ErrorBox, FULL_H, TABLE_Y_TABS, NameAvatar } from '../../components/common/ui';
import { vnd, orderCode, date } from '../../utils/format';
import { useBase } from '../../context/AuthContext';

const FULL = FULL_H;

// Khách hàng: bảng khách bên trái, bấm 1 dòng để xem chi tiết bên phải; thêm / sửa trong hộp thoại, khóa tài khoản
export default function KhachHang() {
  const { message } = App.useApp();
  const [customers, setCustomers] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [tab, setTab] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState(null);   // khách đang xem chi tiết
  const [detail, setDetail] = useState(null);   // { orders, addresses } của khách đang xem
  const [editing, setEditing] = useState(null); // null = đóng; {} = thêm; khách = sửa

  // Tìm theo tên/SĐT/email: đợi gõ xong 300ms rồi mới gọi API
  useEffect(() => {
    const timer = setTimeout(load, 300);
    return () => clearTimeout(timer);
  }, [keyword]);

  function load() {
    setLoading(true);
    return api.get('/api/customers' + (keyword ? '?keyword=' + encodeURIComponent(keyword) : ''))
      .then(data => { setCustomers(data); setError(''); })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }

  // Mở / đóng chi tiết: lấy đơn và địa chỉ của khách
  function toggleDetail(c) {
    if (openId === c.id) return setOpenId(null);
    setOpenId(c.id);
    setDetail(null);
    Promise.all([api.get(`/api/orders/customer/${c.id}`), api.get(`/api/customers/${c.id}/addresses`)])
      .then(([orders, addresses]) => setDetail({ orders, addresses }))
      .catch(e => setDetail({ error: e.message }));
  }

  // Khóa / mở khóa tài khoản khách
  const toggleLock = (c) => api.put('/api/customers/' + c.id, { active: !c.active })
    .then(() => { message.success(c.active ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản'); load(); })
    .catch(e => message.error(e.message));

  const activeCount = customers.filter(c => c.active).length;
  const shown = customers.filter(c => tab === 'ALL' || (tab === 'ACTIVE') === !!c.active);
  const current = customers.find(c => c.id === openId);

  const columns = [
    { title: 'Khách hàng', render: (c) => (
      <Flex align="center" gap={10}>
        <NameAvatar name={c.name}/>
        <div><Typography.Text strong>{c.name}</Typography.Text><br /><Typography.Text type="secondary" style={{ fontSize: 12.5 }}>{c.phoneNumber}</Typography.Text></div>
      </Flex>
    ) },
    { title: 'Email', dataIndex: 'email', ellipsis: true },
    { title: 'Ngày sinh', dataIndex: 'dateOfBirth', width: 120, render: date },
    { title: 'Trạng thái', dataIndex: 'active', width: 150, render: (on) => <Tag color={on ? 'success' : 'error'}>{on ? 'Đang hoạt động' : 'Đã khóa'}</Tag> }
  ];

  return (
    <div className="page">
      <PageHeader title="Khách hàng" onRefresh={load}>
        <SearchBox value={keyword} onChange={setKeyword} placeholder="Tên, SĐT hoặc email" />
        <Button type="primary" icon={<Icon name="plus" />} onClick={() => setEditing({})}>Thêm khách</Button>
      </PageHeader>

      {/* Hai khung cao bằng nhau tới đáy màn hình: bảng khách | chi tiết khách đang chọn */}
      <Flex gap={20} style={{ height: FULL }}>
        <Card title={<Tabs value={tab} onChange={setTab} items={[
          { key: 'ALL', label: 'Tất cả', count: customers.length },
          { key: 'ACTIVE', label: 'Đang hoạt động', count: activeCount },
          { key: 'LOCKED', label: 'Đã khóa', count: customers.length - activeCount }
        ]} />} style={{ flex: '1 1 560px', minWidth: 0, height: '100%', overflow: 'hidden' }} styles={{ body: { padding: 0 } }}>
          <Table rowKey="id" size="middle" loading={loading} columns={columns} dataSource={shown} pagination={false}
            scroll={{ y: TABLE_Y_TABS }} locale={{ emptyText: error ? <ErrorBox text={error} /> : 'Không có khách nào khớp.' }}
            rowClassName={(c) => (c.id === openId ? 'ant-table-row-selected' : '')}
            onRow={(c) => ({ onClick: () => toggleDetail(c), style: { cursor: 'pointer' } })} />
        </Card>

        <Card title="Chi tiết khách" style={{ flex: '0 1 400px', minWidth: 0, height: '100%', display: 'flex', flexDirection: 'column' }}
          styles={{ body: { flex: 1, overflowY: 'auto' } }}>
          {current
            ? <CustomerDetail customer={current} detail={detail} onEdit={() => setEditing(current)} onLock={() => toggleLock(current)} />
            : <Empty text="Bấm một khách trong bảng để xem đơn và địa chỉ." />}
        </Card>
      </Flex>

      {editing && <CustomerModal customer={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
    </div>
  );
}

// Chi tiết 1 khách: nút thao tác, số đơn, đã chi, đơn gần đây, địa chỉ
function CustomerDetail({ customer, detail, onEdit, onLock }) {
  const base = useBase();   // '/admin' hoặc '/employee'
  const orders = detail?.orders || [];
  const spent = orders.filter(o => o.status !== 'CANCELLED').reduce((sum, o) => sum + (o.totalPrice || 0), 0);
  const label = (text) => <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>{text}</Typography.Text>;

  return (
    <Flex vertical gap={16}>
      <Flex align="center" gap={12}>
        <NameAvatar size={48} name={customer.name} />
        <div style={{ minWidth: 0 }}>
          <Typography.Text strong style={{ fontSize: 16 }}>{customer.name}</Typography.Text><br />
          {label(`${customer.phoneNumber}${customer.email ? ' · ' + customer.email : ''}`)}
        </div>
      </Flex>
      <Space wrap>
        <Link to={base + '/tao-don'}><Button type="primary" size="small">Tạo đơn cho khách</Button></Link>
        <Button size="small" icon={<Icon name="edit" size={14} />} onClick={onEdit}>Sửa</Button>
        <Popconfirm title={customer.active ? `Khóa tài khoản của ${customer.name}?` : `Mở khóa tài khoản của ${customer.name}?`} onConfirm={onLock}>
          <Button size="small" danger={customer.active}>{customer.active ? 'Khóa' : 'Mở khóa'}</Button>
        </Popconfirm>
      </Space>

      {!detail && <Loading />}
      <ErrorBox text={detail?.error} />
      {detail && !detail.error && <>
        <Flex gap={12}>
          <Card size="small" style={{ flex: 1 }}><Statistic title="Số đơn" value={orders.length} /></Card>
          <Card size="small" style={{ flex: 1 }}><Statistic title="Đã chi" value={vnd(spent)} /></Card>
        </Flex>

        <div>
          {label('Đơn gần đây')}
          <List size="small" locale={{ emptyText: 'Khách chưa có đơn nào.' }}
            dataSource={[...orders].sort((a, b) => b.id - a.id).slice(0, 3)} renderItem={o => (
              <List.Item>
                <Link to={base + '/don-hang/' + o.id} style={{ color: 'inherit', width: '100%' }}>
                  <Flex align="center" gap={8}>
                    <span className="mono" style={{ fontSize: 12 }}>{orderCode(o.id)}</span>
                    <Typography.Text ellipsis style={{ flex: 1 }}>{o.items?.map(i => i.serviceName).join(', ')}</Typography.Text>
                    <StatusChip status={o.status} />
                  </Flex>
                  <Typography.Text strong>{vnd(o.totalPrice)}</Typography.Text>
                </Link>
              </List.Item>
            )} />
        </div>

        <div>
          {label('Địa chỉ')}
          <List size="small" locale={{ emptyText: 'Chưa có địa chỉ.' }} dataSource={detail.addresses} renderItem={a => (
            <List.Item>
              <span>{a.address}{a.deliveryAreaName && <Typography.Text type="secondary">, {a.deliveryAreaName}</Typography.Text>}
                {a.isDefault && <Tag color="blue" style={{ marginInlineStart: 6 }}>Mặc định</Tag>}</span>
            </List.Item>
          )} />
        </div>
      </>}
    </Flex>
  );
}

// Hộp thoại thêm / sửa khách: có id thì PUT, không thì POST
function CustomerModal({ customer, onClose, onSaved }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const isNew = !customer.id;

  const save = async (v) => {
    const body = { name: v.name, phoneNumber: v.phoneNumber, email: v.email || '', password: v.password || '', dateOfBirth: v.dateOfBirth ? v.dateOfBirth.format('YYYY-MM-DD') : null };
    try {
      await (isNew ? api.post('/api/customers', body) : api.put('/api/customers/' + customer.id, body));
      message.success(isNew ? 'Đã thêm khách' : 'Đã lưu thông tin khách');
      onSaved();
    } catch (e) { message.error(e.message); }
  };

  return (
    <Modal open title={isNew ? 'Thêm khách' : 'Sửa thông tin khách'} okText="Lưu" cancelText="Hủy" onCancel={onClose} onOk={() => form.submit()} destroyOnHidden>
      <Form form={form} layout="vertical" onFinish={save} requiredMark={false} initialValues={{
        name: customer.name || '', phoneNumber: customer.phoneNumber || '', email: customer.email || '',
        dateOfBirth: customer.dateOfBirth ? dayjs(customer.dateOfBirth) : null
      }}>
        <Flex gap={12}>
          <Form.Item name="name" label="Họ tên" style={{ flex: 1 }} rules={[{ required: true, whitespace: true, message: 'Nhập họ tên' }]}><Input /></Form.Item>
          <Form.Item name="phoneNumber" label="Số điện thoại" style={{ flex: 1 }} rules={[{ required: true, whitespace: true, message: 'Nhập số điện thoại' }]}><Input type="tel" /></Form.Item>
        </Flex>
        <Flex gap={12}>
          <Form.Item name="email" label="Email" style={{ flex: 1 }} rules={[{ required: isNew, message: 'Nhập email' }, { type: 'email', message: 'Email chưa đúng dạng' }]}>
            <Input placeholder="ten@email.com" />
          </Form.Item>
          <Form.Item name="dateOfBirth" label="Ngày sinh" style={{ flex: 1 }}><DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} /></Form.Item>
        </Flex>
        <Form.Item name="password" label={isNew ? 'Mật khẩu' : 'Mật khẩu mới (để trống nếu giữ nguyên)'} style={{ marginBottom: 0 }}
          rules={[{ required: isNew, message: 'Nhập mật khẩu' }]}>
          <Input.Password autoComplete="new-password" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
