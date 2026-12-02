import { useEffect, useState } from 'react';
import { App, Button, Card, Form, Input, Modal, Popconfirm, Space, Switch, Table, Tag, Typography } from 'antd';
import { api } from '../../services/api';
import Icon from '../../components/common/Icon';
import { PageHeader, ErrorBox, FULL_H, TABLE_Y } from '../../components/common/ui';

// Phương thức thanh toán: bảng danh sách, thêm / sửa trong hộp thoại
export default function ThanhToan() {
  const { message } = App.useApp();
  const [methods, setMethods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState('');
  const [editing, setEditing] = useState(null);   // null = đóng; {} = thêm; phương thức = sửa

  const load = () => api.get('/api/payment-methods').then(setMethods).catch(e => { setLoadErr(e.message); return false; }).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  // Bật / tắt: gửi lại đủ trường, chỉ đổi isActive
  const toggle = (m) => api.put(`/api/payment-methods/${m.id}`, { name: m.name, description: m.description, isActive: !m.isActive })
    .then(() => { message.success((m.isActive ? 'Đã tạm ngưng ' : 'Đã dùng lại ') + m.name); load(); })
    .catch(e => message.error(e.message));

  const remove = (m) => api.del(`/api/payment-methods/${m.id}`)
    .then(() => { message.success('Đã xóa ' + m.name); load(); })
    .catch(() => message.error('Không xóa được vì đã có thanh toán dùng phương thức này. Hãy tạm ngưng.'));

  const columns = [
    { title: 'Tên', dataIndex: 'name', width: 220, render: (n) => <Typography.Text strong>{n}</Typography.Text> },
    { title: 'Mô tả', dataIndex: 'description', render: (d) => <Typography.Text type="secondary">{d}</Typography.Text> },
    { title: 'Trạng thái', dataIndex: 'isActive', width: 120, render: (on) => <Tag color={on ? 'success' : 'default'}>{on ? 'Đang dùng' : 'Tạm ngưng'}</Tag> },
    { align: 'right', width: 230, render: (m) => (
      <Space>
        <Button size="small" onClick={() => setEditing(m)}>Sửa</Button>
        <Popconfirm title={m.isActive ? `Tạm ngưng "${m.name}"?` : `Dùng lại "${m.name}"?`} description={m.isActive && 'Quầy và shipper sẽ không chọn được phương thức này.'} onConfirm={() => toggle(m)}>
          <Button size="small">{m.isActive ? 'Tạm ngưng' : 'Dùng lại'}</Button>
        </Popconfirm>
        <Popconfirm title={`Xóa phương thức "${m.name}"?`} okButtonProps={{ danger: true }} okText="Xóa" onConfirm={() => remove(m)}>
          <Button size="small" danger>Xóa</Button>
        </Popconfirm>
      </Space>
    ) }
  ];

  return (
    <div className="page">
      <PageHeader title="Thanh toán" onRefresh={load}>
        <Button type="primary" icon={<Icon name="plus" />} onClick={() => setEditing({})}>Thêm phương thức</Button>
      </PageHeader>

      <Card style={{ height: FULL_H, overflow: 'hidden' }} styles={{ body: { padding: 0 } }}>
        <Table rowKey="id" size="middle" loading={loading} columns={columns} dataSource={methods} pagination={false}
          scroll={{ x: 'max-content', y: TABLE_Y }} locale={{ emptyText: loadErr ? <ErrorBox text={loadErr} /> : 'Chưa có phương thức nào.' }}
          onRow={(m) => ({ style: { opacity: m.isActive ? 1 : 0.55 } })} />
      </Card>

      {editing && <MethodModal method={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
    </div>
  );
}

// Hộp thoại thêm / sửa phương thức
function MethodModal({ method, onClose, onSaved }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const isNew = !method.id;

  const save = async (values) => {
    if (saving) return;
    setSaving(true);
    const body = { name: values.name.trim(), description: values.description || '', isActive: values.isActive };
    try {
      await (isNew ? api.post('/api/payment-methods', body) : api.put(`/api/payment-methods/${method.id}`, body));
      message.success(isNew ? 'Đã thêm ' + body.name : 'Đã lưu');
      onSaved();
    } catch (e) { message.error(e.message); }
    finally { setSaving(false); }
  };

  return (
    <Modal open title={isNew ? 'Thêm phương thức' : 'Sửa phương thức'} okText="Lưu" cancelText="Hủy" confirmLoading={saving} onCancel={onClose} onOk={() => form.submit()} destroyOnHidden>
      <Form form={form} layout="vertical" onFinish={save} requiredMark={false}
        initialValues={{ name: method.name, description: method.description || '', isActive: isNew ? true : !!method.isActive }}>
        <Form.Item name="name" label="Tên phương thức" rules={[{ required: true, whitespace: true, message: 'Nhập tên phương thức' }]}>
          <Input maxLength={255} placeholder="VD: Ví điện tử" />
        </Form.Item>
        <Form.Item name="description" label="Mô tả">
          <Input.TextArea maxLength={255} rows={3} placeholder="Hướng dẫn ngắn cho nhân viên" />
        </Form.Item>
        <Form.Item name="isActive" label="Đang dùng" valuePropName="checked" style={{ marginBottom: 0 }}>
          <Switch />
        </Form.Item>
      </Form>
    </Modal>
  );
}
