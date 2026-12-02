import { useEffect, useState } from 'react';
import { App, Badge, Button, Card, Flex, Form, Image, Input, List, Menu, Modal, Popconfirm, Radio, Select, Space, Switch, Table, Tag, Typography, Upload } from 'antd';
import { api } from '../../services/api';
import { readPhoto } from '../../utils/image';
import { vnd, unit } from '../../utils/format';
import Icon from '../../components/common/Icon';
import { PageHeader, MoneyInput, FULL_H, TABLE_Y } from '../../components/common/ui';

// Bảng giá dịch vụ: lọc theo danh mục bên trái, bảng bên phải, thêm / sửa trong hộp thoại
export default function DichVu() {
  const { message } = App.useApp();
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [catId, setCatId] = useState('ALL');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null);     // null = đóng; {} = thêm mới; dịch vụ = sửa
  const [showCats, setShowCats] = useState(false);

  // Tải dịch vụ (cả cái đang tạm ngưng) và danh mục
  const load = () => Promise.all([api.get('/api/services?all=true'), api.get('/api/service-categories')])
    .then(([svcs, cats]) => { setServices(svcs); setCategories(cats); })
    .catch(e => { message.error(e.message); return false; })
    .finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const countOf = (id) => services.filter(s => s.categoryId === id).length;
  const shown = services.filter(s => (catId === 'ALL' || s.categoryId === catId) && s.name.toLowerCase().includes(q.trim().toLowerCase()));

  // Bật / tắt bán dịch vụ (đã có đơn dùng thì chỉ tạm ngưng, không xóa)
  const toggle = (s) => api.put(`/api/services/${s.id}/toggle-active`).then(load).catch(e => message.error(e.message));

  const columns = [
    { dataIndex: 'imageUrl', width: 64, render: (src) => src && <Image src={src} width={40} height={40} style={{ objectFit: 'cover', borderRadius: 8 }} /> },
    { title: 'Dịch vụ', render: (s) => <><Typography.Text strong>{s.name}</Typography.Text><Typography.Paragraph type="secondary" ellipsis={{ rows: 2 }} style={{ margin: 0, fontSize: 12.5 }}>{s.description}</Typography.Paragraph></> },
    { title: 'Danh mục', dataIndex: 'categoryName', width: 170 },
    { title: 'Đơn giá', align: 'right', width: 140, render: (s) => <><b>{vnd(s.price)}</b><Typography.Text type="secondary">/{unit(s.unit)}</Typography.Text></> },
    { title: 'Trạng thái', width: 120, render: (s) => <Tag color={s.isActive ? 'success' : 'default'}>{s.isActive ? 'Đang dùng' : 'Tạm ngưng'}</Tag> },
    { align: 'right', width: 190, render: (s) => (
      <Space>
        <Button size="small" onClick={() => setEditing(s)}>Sửa</Button>
        <Popconfirm title={s.isActive ? `Tạm ngưng "${s.name}"?` : `Dùng lại "${s.name}"?`} description={s.isActive && 'Dịch vụ sẽ ẩn khỏi danh sách chọn ở app khách và quầy; khách có trong giỏ cần bỏ ra.'} onConfirm={() => toggle(s)}>
          <Button size="small">{s.isActive ? 'Tạm ngưng' : 'Dùng lại'}</Button>
        </Popconfirm>
      </Space>
    ) }
  ];

  return (
    <div className="page">
      <PageHeader title="Dịch vụ" onRefresh={load}>
        <Input.Search allowClear placeholder="Tìm dịch vụ, VD vest" value={q} onChange={e => setQ(e.target.value)} style={{ width: 260 }} />
        <Button type="primary" icon={<Icon name="plus" />} onClick={() => setEditing({ categoryId: catId === 'ALL' ? categories[0]?.id : catId })}>Thêm dịch vụ</Button>
      </PageHeader>

      {/* Hai khung cao bằng nhau, phủ tới đáy màn hình; danh sách dài thì cuộn bên trong */}
      <Flex gap={20} style={{ height: FULL_H }}>
        <Card title="Danh mục" size="small" style={{ width: 260, flex: 'none', display: 'flex', flexDirection: 'column' }}
          styles={{ body: { padding: 6, flex: 1, overflowY: 'auto' } }}
          extra={<Button size="small" icon={<Icon name="edit" size={14} />} onClick={() => setShowCats(true)}>Sửa danh mục</Button>}>
          <Menu mode="inline" selectedKeys={[String(catId)]} style={{ border: 0 }} onClick={({ key }) => setCatId(key === 'ALL' ? 'ALL' : Number(key))}
            items={[{ id: 'ALL', name: 'Tất cả', n: services.length }, ...categories.map(c => ({ ...c, n: countOf(c.id) }))].map(c => ({
              key: String(c.id),
              label: <Flex justify="space-between" gap={8}><Typography.Text ellipsis title={c.name}>{c.name}</Typography.Text><Badge count={c.n} showZero color="#E2E7EE" style={{ color: '#4B5565' }} /></Flex>
            }))} />
        </Card>

        <Card style={{ flex: 1, minWidth: 0, overflow: 'hidden' }} styles={{ body: { padding: 0 } }}>
          <Table rowKey="id" size="middle" loading={loading} columns={columns} dataSource={shown} pagination={false}
            scroll={{ x: 'max-content', y: TABLE_Y }} locale={{ emptyText: 'Không có dịch vụ nào khớp.' }}
            onRow={(s) => ({ style: { opacity: s.isActive ? 1 : 0.55 } })} />
        </Card>
      </Flex>

      {editing && <ServiceModal service={editing} categories={categories} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
      {showCats && <CategoryModal categories={categories} countOf={countOf} onClose={() => setShowCats(false)} onChanged={load} />}
    </div>
  );
}

// Hộp thoại thêm / sửa dịch vụ. PUT phải gửi đủ trường vì backend ghi đè hết
function ServiceModal({ service, categories, onClose, onSaved }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const imageUrl = Form.useWatch('imageUrl', form);
  const isNew = !service.id;

  const save = async (values) => {
    if (saving) return;
    setSaving(true);
    try {
      const body = { ...values, name: values.name.trim() };
      await (isNew ? api.post('/api/services', body) : api.put(`/api/services/${service.id}`, body));
      message.success(isNew ? `Đã thêm ${body.name}` : 'Đã lưu');
      onSaved();
    } catch (e) { message.error(e.message); }
    finally { setSaving(false); }
  };

  // Chọn ảnh từ máy: thu nhỏ còn 480px rồi lưu dạng dataURL; trả false để Upload không tự gửi lên server
  const pick = (file) => { readPhoto(file, 480).then(url => form.setFieldValue('imageUrl', url)).catch(() => message.error('Không đọc được ảnh này.')); return false; };

  return (
    <Modal open title={isNew ? 'Thêm dịch vụ' : 'Sửa dịch vụ'} okText="Lưu" cancelText="Hủy" confirmLoading={saving} onCancel={onClose} onOk={() => form.submit()} destroyOnHidden>
      <Form form={form} layout="vertical" onFinish={save} requiredMark={false}
        initialValues={{ unit: 'KG', isActive: true, imageUrl: '', ...service }}>
        <Form.Item name="name" label="Tên dịch vụ" rules={[{ required: true, whitespace: true, message: 'Nhập tên dịch vụ' }]}>
          <Input maxLength={255} placeholder="VD: Giặt ủi áo sơ mi" />
        </Form.Item>
        <Flex gap={12}>
          <Form.Item name="categoryId" label="Danh mục" rules={[{ required: true, message: 'Chọn danh mục' }]} style={{ flex: 1 }}>
            <Select options={categories.map(c => ({ value: c.id, label: c.name }))} />
          </Form.Item>
          <Form.Item name="price" label="Giá" rules={[{ required: true, type: 'number', min: 1000, max: 10000000, message: 'Giá từ 1.000 đến 10.000.000 đ' }]} style={{ flex: 1 }}>
            <MoneyInput min={1000} max={10000000} precision={0} />
          </Form.Item>
        </Flex>
        <Form.Item name="unit" label="Đơn vị">
          <Radio.Group options={[{ value: 'KG', label: 'Theo kg' }, { value: 'ITEM', label: 'Theo món' }]} />
        </Form.Item>
        <Form.Item name="description" label="Mô tả">
          <Input.TextArea maxLength={255} rows={2} />
        </Form.Item>
        <Form.Item label="Ảnh">
          <Flex gap={12} align="center">
            {imageUrl ? <Image src={imageUrl} width={72} height={72} style={{ objectFit: 'cover', borderRadius: 10 }} /> : null}
            <Flex vertical gap={8} style={{ flex: 1 }}>
              <Space>
                <Upload accept="image/*" showUploadList={false} beforeUpload={pick}><Button icon={<Icon name="camera" size={14} />}>Chọn ảnh từ máy</Button></Upload>
                {imageUrl && <Button type="text" onClick={() => form.setFieldValue('imageUrl', '')}>Bỏ ảnh</Button>}
              </Space>
              {/* Ảnh chọn từ máy là chuỗi dataURL rất dài: không hiện trong ô link */}
              <Input placeholder="Hoặc dán link ảnh https://…" value={imageUrl?.startsWith('data:') ? '' : imageUrl}
                onChange={e => form.setFieldValue('imageUrl', e.target.value)} />
            </Flex>
          </Flex>
        </Form.Item>
        <Form.Item name="imageUrl" hidden><Input /></Form.Item>
        <Form.Item name="isActive" label="Đang dùng" valuePropName="checked" style={{ marginBottom: 0 }}>
          <Switch />
        </Form.Item>
      </Form>
    </Modal>
  );
}

// Hộp thoại danh mục: đổi tên, xóa (khi không còn dịch vụ), thêm mới
function CategoryModal({ categories, countOf, onClose, onChanged }) {
  const { message } = App.useApp();
  const [newName, setNewName] = useState('');
  const run = (call, ok) => call.then(() => { message.success(ok); onChanged(); }).catch(e => message.error(e.message));

  return (
    <Modal open title="Danh mục dịch vụ" footer={<Button onClick={onClose}>Đóng</Button>} onCancel={onClose}>
      <List size="small" dataSource={categories} renderItem={c => (
        <List.Item actions={[
          <Typography.Text key="n" type="secondary">{countOf(c.id)} DV</Typography.Text>,
          <Popconfirm key="x" title={`Xóa danh mục "${c.name}"?`} disabled={countOf(c.id) > 0} onConfirm={() => run(api.del(`/api/service-categories/${c.id}`), 'Đã xóa')}>
            <Button size="small" danger disabled={countOf(c.id) > 0} title={countOf(c.id) > 0 ? 'Còn dịch vụ, chuyển dịch vụ sang danh mục khác trước' : ''}>Xóa</Button>
          </Popconfirm>
        ]}>
          {/* Sửa tên xong bấm ra ngoài là lưu */}
          <Typography.Text editable={{ onChange: (name) => name.trim() && name !== c.name && run(api.put(`/api/service-categories/${c.id}`, { name: name.trim() }), 'Đã đổi tên') }}>{c.name}</Typography.Text>
        </List.Item>
      )} />
      <Space.Compact style={{ width: '100%', marginTop: 12 }}>
        <Input maxLength={255} placeholder="Tên danh mục mới" value={newName} onChange={e => setNewName(e.target.value)} onPressEnter={() => newName.trim() && run(api.post('/api/service-categories', { name: newName.trim() }), 'Đã thêm').then(() => setNewName(''))} />
        <Button type="primary" onClick={() => newName.trim() && run(api.post('/api/service-categories', { name: newName.trim() }), 'Đã thêm').then(() => setNewName(''))}>Thêm</Button>
      </Space.Compact>
    </Modal>
  );
}
