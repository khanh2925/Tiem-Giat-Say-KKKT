import { useEffect, useState } from 'react';
import { App, Button, Card, Col, DatePicker, Flex, Form, Input, List, Modal, Popconfirm, Row, Select, Space, Table, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import { PageHeader, Tabs, SearchBox, ErrorBox, FULL_H, TABLE_Y_TABS, NameAvatar } from '../../components/common/ui';
import { WORK_SHIFT, WORK_STATUS, ROLE_LABEL } from '../../constants/status';
import { date } from '../../utils/format';

// Backend chưa có API danh sách vai trò, nên ghi sẵn id theo bảng role trong DB
const ROLES = [{ id: 1, name: 'ADMIN' }, { id: 2, name: 'STAFF' }, { id: 3, name: 'SHIPPER' }];
const ROLE_COLOR = { ADMIN: 'purple', STAFF: 'blue', SHIPPER: 'orange' };
const STATUS_COLOR = { ACTIVE: 'success', PROBATION: 'warning', INACTIVE: 'default' };
const optionsOf = (map) => Object.entries(map).map(([value, label]) => ({ value, label }));
const FULL = FULL_H;

// Nhân viên: bảng nhân viên bên trái, phân ca bên phải, thêm / sửa trong hộp thoại
export default function NhanVien() {
  const { user } = useAuth();
  const { message } = App.useApp();
  const [employees, setEmployees] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [shiftFilter, setShiftFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);   // null = đóng; {} = thêm; nhân viên = sửa

  const load = () => api.get('/api/employees')
    .then(data => { setEmployees(data); setError(''); })
    .catch(e => { setError(e.message); return false; })
    .finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  // Cho nghỉ (DELETE: backend chuyển sang Đã nghỉ) hoặc cho làm lại
  async function toggleWork(e) {
    const quitting = e.workStatus !== 'INACTIVE';
    try {
      if (quitting) await api.del('/api/employees/' + e.id);
      else await api.put('/api/employees/' + e.id, { active: true, workStatus: 'ACTIVE' });
      message.success(quitting ? 'Đã chuyển sang Đã nghỉ' : 'Nhân viên đã đi làm lại');
      load();
    } catch (err) { message.error(err.message); }
  }

  // Lọc theo từ khóa, vai trò, ca
  const kw = keyword.trim().toLowerCase();
  const shown = employees.filter(e =>
    (roleFilter === 'ALL' || e.roleName === roleFilter) &&
    (!shiftFilter || e.shift === shiftFilter) &&
    (!kw || e.name?.toLowerCase().includes(kw) || e.phoneNumber?.includes(kw)));
  const working = employees.filter(e => e.workStatus !== 'INACTIVE');
  const roleTabs = [{ key: 'ALL', label: 'Tất cả', count: employees.length },
    ...ROLES.map(r => ({ key: r.name, label: ROLE_LABEL[r.name], count: employees.filter(e => e.roleName === r.name).length }))];

  const columns = [
    { title: 'Nhân viên', render: (e) => (
      <Flex align="center" gap={10}>
        <NameAvatar name={e.name} />
        <div><Typography.Text strong>{e.name}</Typography.Text><br /><Typography.Text type="secondary" style={{ fontSize: 12.5 }}>{e.phoneNumber}</Typography.Text></div>
      </Flex>
    ) },
    { title: 'Vai trò', dataIndex: 'roleName', width: 120, render: (r) => <Tag color={ROLE_COLOR[r]}>{ROLE_LABEL[r] || 'Chưa có vai trò'}</Tag> },
    { title: 'Tình trạng', dataIndex: 'workStatus', width: 120, render: (s) => <Tag color={STATUS_COLOR[s] || 'default'}>{WORK_STATUS[s] || s}</Tag> },
    { title: 'Ca làm', dataIndex: 'shift', width: 140, render: (s) => WORK_SHIFT[s] || <Typography.Text type="secondary">Chưa xếp ca</Typography.Text> },
    { title: 'Vào làm', dataIndex: 'joinDate', width: 110, render: (d) => d && date(d) },
    { align: 'right', width: 190, render: (e) => {
      const quit = e.workStatus === 'INACTIVE';
      const isSelf = user?.id === e.id;
      return (
        <Space>
          <Button size="small" icon={<Icon name="edit" size={14} />} onClick={() => setEditing(e)}>Sửa</Button>
          {isSelf ? (
            <Button size="small" disabled title="Không thể tự cho nghỉ tài khoản đang đăng nhập">Cho nghỉ</Button>
          ) : (
            <Popconfirm title={quit ? `Cho ${e.name} đi làm lại?` : `Cho ${e.name} nghỉ việc?`} onConfirm={() => toggleWork(e)}>
              <Button size="small" danger={!quit}>{quit ? 'Đi làm lại' : 'Cho nghỉ'}</Button>
            </Popconfirm>
          )}
        </Space>
      );
    } }
  ];

  return (
    <div className="page">
      <PageHeader title="Nhân viên" onRefresh={load}>
        <SearchBox value={keyword} onChange={setKeyword} placeholder="Tên hoặc SĐT" />
        <Button type="primary" icon={<Icon name="plus" />} onClick={() => setEditing({})}>Thêm nhân viên</Button>
      </PageHeader>

      <Flex gap={20} style={{ height: FULL }}>
        {/* Bảng nhân viên: lọc vai trò (kèm số lượng) và ca */}
        <Card title={<Tabs items={roleTabs} value={roleFilter} onChange={setRoleFilter} />} style={{ flex: 1, minWidth: 0, overflow: 'hidden' }} styles={{ body: { padding: 0 } }}
          extra={<Select value={shiftFilter} onChange={setShiftFilter} style={{ width: 170 }} aria-label="Lọc theo ca" options={[{ value: '', label: 'Mọi ca làm' }, ...optionsOf(WORK_SHIFT)]} />}>
          <Table rowKey="id" size="middle" loading={loading} columns={columns} dataSource={shown} pagination={false}
            scroll={{ x: 'max-content', y: TABLE_Y_TABS }} locale={{ emptyText: error ? <ErrorBox text={error} /> : 'Không có nhân viên nào khớp.' }}
            onRow={(e) => ({ style: { opacity: e.workStatus === 'INACTIVE' ? 0.55 : 1 } })} />
        </Card>

        {/* Ai đang làm ca nào */}
        <Card title="Phân ca" style={{ width: 300, flex: 'none', display: 'flex', flexDirection: 'column' }} styles={{ body: { flex: 1, overflowY: 'auto', paddingTop: 4 } }}>
          <List dataSource={Object.entries(WORK_SHIFT)} renderItem={([k, v]) => (
            <List.Item>
              <List.Item.Meta title={v} description={working.filter(e => e.shift === k).map(e => e.name).join(', ') || 'Chưa có ai'} />
            </List.Item>
          )} />
        </Card>
      </Flex>

      {editing && <EmployeeModal employee={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
    </div>
  );
}

// Hộp thoại thêm / sửa nhân viên: có id thì PUT, chưa có thì POST
function EmployeeModal({ employee: e, onClose, onSaved }) {
  const { user } = useAuth();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const isNew = !e.id;
  const isSelf = !isNew && user?.id === e.id;
  const item = (name, label, input, rules) => <Col span={12}><Form.Item name={name} label={label} rules={rules}>{input}</Form.Item></Col>;

  const save = async (v) => {
    if (saving) return;
    setSaving(true);
    const body = { ...v, password: v.password || '', address: v.address || '', joinDate: v.joinDate ? v.joinDate.format('YYYY-MM-DD') : null };
    try {
      await (isNew ? api.post('/api/employees', body) : api.put('/api/employees/' + e.id, body));
      message.success(isNew ? 'Đã thêm nhân viên' : 'Đã lưu thông tin nhân viên');
      onSaved();
    } catch (err) { message.error(err.message); }
    finally { setSaving(false); }
  };

  return (
    <Modal open title={isNew ? 'Thêm nhân viên' : 'Sửa nhân viên'} okText="Lưu" cancelText="Hủy" confirmLoading={saving} onCancel={onClose} onOk={() => form.submit()} width={620} destroyOnHidden>
      <Form form={form} layout="vertical" onFinish={save} requiredMark={false} initialValues={isNew
        ? { roleId: 2, shift: 'MORNING', workStatus: 'PROBATION', joinDate: dayjs() }
        : { name: e.name || '', phoneNumber: e.phoneNumber || '', email: e.email || '', roleId: e.roleId || 2, shift: e.shift || 'MORNING',
            workStatus: e.workStatus || 'ACTIVE', joinDate: e.joinDate ? dayjs(e.joinDate) : null, address: e.address || '' }}>
        <Row gutter={12}>
          {item('name', 'Họ tên', <Input maxLength={255} />, [{ required: true, whitespace: true, message: 'Nhập họ tên' }])}
          {item('phoneNumber', 'Số điện thoại', <Input type="tel" />, [{ required: true, whitespace: true, message: 'Nhập số điện thoại' }])}
          {item('email', 'Email (dùng để đăng nhập)', <Input maxLength={255} placeholder="ten@kkkt.vn" />, [{ required: true, whitespace: true, message: 'Nhập email' }, { type: 'email', message: 'Email chưa đúng dạng' }])}
          {item('password', isNew ? 'Mật khẩu' : 'Mật khẩu mới (để trống nếu giữ nguyên)', <Input.Password autoComplete="new-password" />, [
            { required: isNew, message: 'Nhập mật khẩu' },
            { validator: (_, v) => (!v ? Promise.resolve() : /\s/.test(v) ? Promise.reject(new Error('Mật khẩu không được chứa khoảng trắng')) : v.length >= 6 ? Promise.resolve() : Promise.reject(new Error('Mật khẩu cần ít nhất 6 ký tự'))) }
          ])}
          {item('roleId', 'Vai trò', <Select disabled={isSelf} options={ROLES.map(r => ({ value: r.id, label: ROLE_LABEL[r.name] }))} />)}
          {item('shift', 'Ca làm việc', <Select options={optionsOf(WORK_SHIFT)} />)}
          {item('workStatus', 'Tình trạng', <Select disabled={isSelf} options={optionsOf(WORK_STATUS)} />)}
          {item('joinDate', 'Ngày vào làm', <DatePicker format="DD/MM/YYYY" disabledDate={d => d && d > dayjs().endOf('day')} style={{ width: '100%' }} />)}
          <Col span={24}><Form.Item name="address" label="Địa chỉ" style={{ marginBottom: 0 }}><Input maxLength={255} /></Form.Item></Col>
        </Row>
      </Form>
    </Modal>
  );
}
