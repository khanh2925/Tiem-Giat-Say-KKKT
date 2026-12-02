import { useEffect, useState } from 'react';
import { App, Button, Card, DatePicker, Flex, Form, Input, InputNumber, Modal, Popconfirm, Space, Switch, Table, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { api } from '../../services/api';
import { date } from '../../utils/format';
import Icon from '../../components/common/Icon';
import { PROMO_STATE, promoStateOf } from '../../constants/status';
import { PageHeader, Tabs, SearchBox, FULL_H, TABLE_Y_TABS } from '../../components/common/ui';

const TODAY = new Date().toLocaleDateString('sv-SE'); // "2026-11-13" theo giờ máy
const FILTERS = [['all', 'Tất cả'], ['run', 'Đang chạy'], ['soon', 'Sắp chạy'], ['off', 'Tạm ngưng'], ['exp', 'Hết hạn']];

// Khuyến mãi: tab trạng thái + bảng, thêm / sửa trong hộp thoại
export default function KhuyenMai() {
  const { message } = App.useApp();
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null);   // null = đóng; {} = thêm; khuyến mãi = sửa

  const load = () => api.get('/api/promotions').then(setPromos).catch(e => { message.error(e.message); return false; }).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  // Lọc theo ô tìm và tab trạng thái
  const found = promos.filter(p => p.name.toLowerCase().includes(q.trim().toLowerCase()));
  const shown = found.filter(p => filter === 'all' || promoStateOf(p) === filter);
  const tabs = FILTERS.map(([key, label]) => ({ key, label, count: key === 'all' ? found.length : found.filter(p => promoStateOf(p) === key).length }));

  const run = (call, ok) => call.then(() => { ok && message.success(ok); load(); }).catch(e => message.error(e.message));

  const columns = [
    { title: 'Chương trình', dataIndex: 'name', render: (n) => <Typography.Text strong>{n}</Typography.Text> },
    { title: 'Giảm', dataIndex: 'discount', width: 90, align: 'right', render: (d) => <b>−{d}%</b> },
    { title: 'Điều kiện', dataIndex: 'kg', width: 220, render: (kg) => kg ? `Đơn từ ${kg} kg` : <Typography.Text type="secondary">Không yêu cầu số kg</Typography.Text> },
    { title: 'Thời gian', width: 210, render: (p) => `${date(p.startDate)} – ${date(p.endDate)}` },
    { title: 'Trạng thái', width: 120, render: (p) => { const [label, color] = PROMO_STATE[promoStateOf(p)]; return <Tag color={color}>{label}</Tag>; } },
    { align: 'right', width: 230, render: (p) => (
      <Space>
        <Button size="small" onClick={() => setEditing(p)}>Sửa</Button>
        {promoStateOf(p) !== 'exp' && (
          <Popconfirm title={p.active ? `Tạm ngưng "${p.name}"?` : `Chạy lại "${p.name}"?`} description={p.active && 'Đơn mới sẽ không áp được khuyến mãi này.'} onConfirm={() => run(api.put(`/api/promotions/${p.id}/toggle-active`))}>
            <Button size="small">{p.active ? 'Tạm ngưng' : 'Chạy lại'}</Button>
          </Popconfirm>
        )}
        <Popconfirm title={`Xóa khuyến mãi "${p.name}"?`} okButtonProps={{ danger: true }} okText="Xóa" onConfirm={() => run(api.del(`/api/promotions/${p.id}`), 'Đã xóa')}>
          <Button size="small" danger>Xóa</Button>
        </Popconfirm>
      </Space>
    ) }
  ];

  return (
    <div className="page">
      <PageHeader title="Khuyến mãi" onRefresh={load}>
        <SearchBox value={q} onChange={setQ} placeholder="Tìm tên khuyến mãi" />
        <Button type="primary" icon={<Icon name="plus" />} onClick={() => setEditing({})}>Thêm khuyến mãi</Button>
      </PageHeader>

      <Card title={<Tabs items={tabs} value={filter} onChange={setFilter} />} style={{ height: FULL_H, overflow: 'hidden' }} styles={{ body: { padding: 0 } }}>
        <Table rowKey="id" size="middle" loading={loading} columns={columns} dataSource={shown} pagination={false}
          scroll={{ x: 'max-content', y: TABLE_Y_TABS }} locale={{ emptyText: 'Không có chương trình nào khớp.' }}
          onRow={(p) => ({ style: { opacity: ['off', 'exp'].includes(promoStateOf(p)) ? 0.6 : 1 } })} />
      </Card>

      {editing && <PromoModal promo={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
    </div>
  );
}

// Hộp thoại thêm / sửa: gửi đúng PromotionRequest
function PromoModal({ promo, onClose, onSaved }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const isNew = !promo.id;

  const save = async ({ name, discount, kg, range, active }) => {
    if (saving) return;
    setSaving(true);
    const body = { name: name.trim(), discount, kg: Number(kg) || 0, startDate: range[0].format('YYYY-MM-DD'), endDate: range[1].format('YYYY-MM-DD'), active };
    try {
      await (isNew ? api.post('/api/promotions', body) : api.put(`/api/promotions/${promo.id}`, body));
      message.success(isNew ? 'Đã thêm khuyến mãi' : 'Đã lưu');
      onSaved();
    } catch (e) { message.error(e.message); }
    finally { setSaving(false); }
  };

  return (
    <Modal open title={isNew ? 'Thêm khuyến mãi' : 'Sửa khuyến mãi'} okText="Lưu" cancelText="Hủy" confirmLoading={saving} onCancel={onClose} onOk={() => form.submit()} destroyOnHidden>
      <Form form={form} layout="vertical" onFinish={save} requiredMark={false} initialValues={{
        name: promo.name, discount: promo.discount ?? 10, kg: promo.kg || null, active: promo.active ?? true,
        range: [dayjs(promo.startDate || TODAY), promo.endDate ? dayjs(promo.endDate) : null]
      }}>
        <Form.Item name="name" label="Tên chương trình" rules={[{ required: true, whitespace: true, message: 'Nhập tên chương trình' }]}>
          <Input maxLength={255} />
        </Form.Item>
        <Flex gap={12}>
          <Form.Item name="discount" label="Giảm (%)" style={{ flex: 1 }} rules={[{ required: true, type: 'number', min: 1, max: 100, message: 'Mức giảm từ 1% đến 100%' }]}>
            <InputNumber style={{ width: '100%' }} min={1} max={100} precision={0} suffix="%" />
          </Form.Item>
          <Form.Item name="kg" label="Số kg tối thiểu" style={{ flex: 1 }} rules={[{ type: 'number', min: 0, message: 'Số kg không được âm' }]}>
            <InputNumber style={{ width: '100%' }} min={0} precision={0} placeholder="Trống = không yêu cầu" suffix="kg" />
          </Form.Item>
        </Flex>
        <Form.Item name="range" label="Thời gian chạy" rules={[{
          validator: (_, v) => {
            if (!v?.[0] || !v?.[1]) return Promise.reject(new Error('Chọn đủ ngày bắt đầu và ngày kết thúc'));
            if ((isNew || !v[1].isSame(dayjs(promo.endDate), 'day')) && v[1].isBefore(dayjs(TODAY), 'day')) return Promise.reject(new Error('Ngày kết thúc không được trước hôm nay'));
            return Promise.resolve();
          }
        }]}>
          <DatePicker.RangePicker format="DD/MM/YYYY" style={{ width: '100%' }} placeholder={['Ngày bắt đầu', 'Ngày kết thúc']}
            disabledDate={(d, info) => (isNew || info?.from) && d.isBefore(dayjs(TODAY), 'day')} />
        </Form.Item>
        <Form.Item name="active" label="Cho chạy ngay" valuePropName="checked" style={{ marginBottom: 0 }}>
          <Switch />
        </Form.Item>
      </Form>
    </Modal>
  );
}
