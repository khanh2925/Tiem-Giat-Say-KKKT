import { useEffect, useState } from 'react';
import { App, Button, Card, DatePicker, Descriptions, Flex, Form, Input, List, Modal, Popconfirm, Tag } from 'antd';
import dayjs from 'dayjs';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import { Loading, Empty, ErrorBox } from '../../components/common/ui';
import { vnd, date } from '../../utils/format';
import { AddressModal } from './KhachChung';

export default function TaiKhoan() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');

  // Tải thông tin tài khoản mới nhất
  useEffect(() => {
    api.get(`/api/users/${user.id}`).then(setProfile).catch(e => setError(e.message));
  }, [user.id]);

  if (error) return <ErrorBox text={error} />;
  if (!profile) return <Loading />;

  // Tên trang, đơn, hỗ trợ, đăng xuất đã có ở menu trên và menu dưới tên khách: trang chỉ còn 3 khung cần sửa
  return (
    <div className="kh-account kh-fill">
      <ProfileCard profile={profile} onSaved={setProfile} />
      <AddressCard customerId={user.id} />
      <PasswordCard userId={user.id} />
    </div>
  );
}

// Thông tin cá nhân: xem; bấm Sửa thì mở hộp sửa họ tên, số điện thoại, ngày sinh
function ProfileCard({ profile, onSaved }) {
  const [editing, setEditing] = useState(false);
  return (
    <Card className="kh-pane" title="Thông tin cá nhân" extra={<Button size="small" icon={<Icon name="edit" size={15} />} onClick={() => setEditing(true)}>Sửa</Button>}>
      <Descriptions column={1} size="small" items={[
        { key: 'n', label: 'Họ tên', children: profile.name || '—' },
        { key: 'p', label: 'SĐT', children: profile.phoneNumber || '—' },
        { key: 'e', label: 'Email', children: profile.email || '—' },
        { key: 'd', label: 'Ngày sinh', children: date(profile.dateOfBirth) || 'Chưa cập nhật' }
      ]} />
      {editing && <ProfileModal profile={profile} onClose={() => setEditing(false)} onSaved={p => { onSaved(p); setEditing(false); }} />}
    </Card>
  );
}

// Hộp sửa thông tin cá nhân: PUT /api/users/{id}/profile, xong cập nhật tên / SĐT đang đăng nhập
function ProfileModal({ profile, onClose, onSaved }) {
  const { user, setUser } = useAuth();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const phone = Form.useWatch('phoneNumber', form);

  const save = async (v) => {
    setSaving(true);
    try {
      const res = await api.put(`/api/users/${user.id}/profile`, {
        name: v.name.trim(), phoneNumber: v.phoneNumber, dateOfBirth: v.dateOfBirth ? v.dateOfBirth.format('YYYY-MM-DD') : null
      });
      setUser({ ...user, name: res.name, phoneNumber: res.phoneNumber, roleName: user.roleName });
      onSaved(res);
      message.success('Đã lưu thông tin cá nhân.');
    } catch (e) { message.error(e.message); }
    setSaving(false);
  };

  return (
    <Modal open title="Sửa thông tin cá nhân" okText="Lưu" cancelText="Hủy" confirmLoading={saving} onCancel={onClose} onOk={() => form.submit()} destroyOnHidden>
      <Form form={form} layout="vertical" requiredMark={false} onFinish={save}
        initialValues={{ name: profile.name || '', phoneNumber: profile.phoneNumber || '', dateOfBirth: profile.dateOfBirth ? dayjs(profile.dateOfBirth) : null }}>
        <Form.Item name="name" label="Họ tên" rules={[{ required: true, whitespace: true, message: 'Nhập họ tên.' }]}>
          <Input autoComplete="name" />
        </Form.Item>
        <Form.Item name="phoneNumber" label="Số điện thoại" rules={[{ required: true, pattern: /^0\d{9}$/, message: 'Số điện thoại gồm 10 số, bắt đầu bằng 0.' }]}
          extra={phone && phone !== profile.phoneNumber && 'Đổi số điện thoại thì lần đăng nhập sau bạn dùng số mới.'}>
          <Input type="tel" inputMode="numeric" autoComplete="tel" />
        </Form.Item>
        <Form.Item label="Email (cố định)">
          <Input value={profile.email} disabled />
        </Form.Item>
        <Form.Item name="dateOfBirth" label="Ngày sinh" style={{ marginBottom: 0 }}>
          <DatePicker format="DD/MM/YYYY" allowClear={false} disabledDate={d => d && d > dayjs().subtract(10, 'year').endOf('day')} style={{ width: '100%' }} />
        </Form.Item>
      </Form>
    </Modal>
  );
}

// Sổ địa chỉ: xem, thêm (hộp thoại), xóa (hỏi lại). Địa chỉ mặc định không xóa được
function AddressCard({ customerId }) {
  const { message } = App.useApp();
  const [addresses, setAddresses] = useState(null);
  const [areas, setAreas] = useState([]);
  const [adding, setAdding] = useState(false);

  const load = () => api.get(`/api/customers/${customerId}/addresses`).then(setAddresses)
    .catch(e => { setAddresses([]); message.error(e.message); });

  useEffect(() => {
    load();
    api.get('/api/delivery-areas?activeOnly=true').then(setAreas).catch(() => {});
  }, [customerId]);

  const feeOf = (areaId) => areas.find(a => a.id === areaId)?.feePerTurn;
  const remove = (id) => api.del(`/api/customers/${customerId}/addresses/${id}`)
    .then(load).then(() => message.success('Đã xóa địa chỉ.')).catch(e => message.error(e.message));
  const makeDefault = (id) => api.put(`/api/customers/${customerId}/addresses/${id}/default`)
    .then(load).then(() => message.success('Đã đặt làm địa chỉ mặc định.')).catch(e => message.error(e.message));

  return (
    <Card className="kh-pane" title="Sổ địa chỉ" extra={<Button size="small" icon={<Icon name="plus" size={15} />} onClick={() => setAdding(true)}>Thêm</Button>}>
      <List loading={!addresses} dataSource={addresses || []} locale={{ emptyText: <Empty text="Bạn chưa lưu địa chỉ giao nhận nào." /> }} renderItem={a => (
        <List.Item actions={[
          <Popconfirm key="x" title="Xóa địa chỉ này khỏi sổ?" okText="Xóa" cancelText="Hủy" onConfirm={() => remove(a.id)}>
            <Button size="small" danger aria-label="Xóa địa chỉ" icon={<Icon name="trash" size={15} />} />
          </Popconfirm>
        ]}>
          <List.Item.Meta
            title={<Flex align="center" gap={8}>{a.deliveryAreaName || 'Khu vực giao nhận'}{a.isDefault ? <Tag color="blue" bordered={false}>Mặc định</Tag>
              : <Button type="link" size="small" style={{ padding: 0, height: 'auto', fontSize: 12.5 }} onClick={() => makeDefault(a.id)}>Đặt mặc định</Button>}</Flex>}
            description={<>{a.address}{feeOf(a.deliveryAreaId) !== undefined && <div style={{ fontSize: 12 }}>Phí giao nhận {vnd(feeOf(a.deliveryAreaId))}/lượt</div>}</>} />
        </List.Item>
      )} />
      {adding && (
        <AddressModal customerId={customerId} areas={areas} withDefault initial={{ isDefault: false }} onClose={() => setAdding(false)}
          onSaved={async () => { setAdding(false); await load(); message.success('Đã thêm địa chỉ.'); }} />
      )}
    </Card>
  );
}

// Đổi mật khẩu: gửi mật khẩu mới qua API cập nhật hồ sơ (ô mật khẩu có nút con mắt để hiện chữ)
function PasswordCard({ userId }) {
  const { message, modal } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  const doChange = async ({ current, next }) => {
    if (saving) return;
    setSaving(true);
    try {
      await api.put(`/api/users/${userId}/profile`, { oldPassword: current, password: next });
      form.resetFields();
      message.success('Đã đổi mật khẩu. Lần đăng nhập sau dùng mật khẩu mới.');
    } catch (e) { message.error(e.message); }
    finally { setSaving(false); }
  };

  const change = (values) => {
    modal.confirm({
      title: 'Xác nhận đổi mật khẩu?',
      content: 'Sau khi đổi, lần đăng nhập tiếp theo bạn sẽ sử dụng mật khẩu mới.',
      okText: 'Đổi mật khẩu',
      cancelText: 'Hủy',
      onOk: () => doChange(values)
    });
  };

  return (
    <Card className="kh-pane" title="Đổi mật khẩu">
      <Form form={form} layout="vertical" requiredMark={false} onFinish={change}>
        <Form.Item name="current" label="Mật khẩu hiện tại" rules={[{ required: true, whitespace: true, message: 'Nhập mật khẩu hiện tại.' }]}>
          <Input.Password placeholder="Mật khẩu đang dùng" autoComplete="current-password" />
        </Form.Item>
        <Form.Item name="next" label="Mật khẩu mới" dependencies={['current']} rules={[
          { required: true, min: 6, message: 'Mật khẩu mới cần ít nhất 6 ký tự.' },
          { validator: (_, v) => (!v || !/\s/.test(v) ? Promise.resolve() : Promise.reject(new Error('Mật khẩu không được chứa khoảng trắng.'))) },
          ({ getFieldValue }) => ({ validator: (_, v) => (!v || v !== getFieldValue('current') ? Promise.resolve() : Promise.reject(new Error('Mật khẩu mới phải khác mật khẩu hiện tại.'))) })
        ]}>
          <Input.Password placeholder="Ít nhất 6 ký tự, không dấu cách" autoComplete="new-password" />
        </Form.Item>
        <Form.Item name="again" label="Nhập lại mật khẩu mới" dependencies={['next']} rules={[
          { required: true, message: 'Nhập lại mật khẩu mới.' },
          ({ getFieldValue }) => ({ validator: (_, v) => (!v || v === getFieldValue('next') ? Promise.resolve() : Promise.reject(new Error('Hai ô mật khẩu mới chưa khớp.'))) })
        ]}>
          <Input.Password placeholder="Nhập lại mật khẩu vừa gõ" autoComplete="new-password" />
        </Form.Item>
        <Button type="primary" htmlType="submit" loading={saving}>Đổi mật khẩu</Button>
      </Form>
    </Card>
  );
}
