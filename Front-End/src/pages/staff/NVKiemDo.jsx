import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, App, Button, Card, Flex, Form, Image, Input, InputNumber, Modal, Popconfirm, Radio, Tag, Typography, Upload } from 'antd';
import { api } from '../../services/api';
import { useBase } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import { PageHeader, Stepper, Loading, Empty, ErrorBox } from '../../components/common/ui';
import { orderCode, vnd, unit, qtyText, QTY, chuanSoLuong } from '../../utils/format';
import { readPhoto } from '../../utils/image';
import './NhanVien.css';

// Nhãn tình trạng bấm nhanh, bấm vào sẽ ghép vào ô tình trạng
const CONDITION_TAGS = ['Bình thường', 'Ố bẩn', 'Rách / sờn', 'Phai màu', 'Mất nút'];

export default function NVKiemDo() {
  const base = useBase();   // '/admin' hoặc '/employee'
  const { id } = useParams();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [edits, setEdits] = useState({});           // số lượng / tình trạng đã sửa, theo detailId
  const [photo, setPhoto] = useState(null);         // ảnh vừa chụp, chưa lưu: { src, note }
  const [extraOpen, setExtraOpen] = useState(false); // hộp thêm dịch vụ phát sinh
  const [services, setServices] = useState([]);
  const [busy, setBusy] = useState(false);

  // Tải đơn + danh sách dịch vụ
  useEffect(() => {
    api.get(`/api/orders/${id}`).then(setOrder).catch((e) => setError(e.message));
    api.get('/api/services').then((list) => setServices(list.filter((s) => s.isActive))).catch(() => {});
  }, [id]);

  if (error) return <div className="page"><ErrorBox text={error} /></div>;
  if (!order) return <div className="page"><Loading /></div>;
  // Chỉ kiểm đồ khi đồ đã về tiệm và chưa chốt. Đơn còn chờ tiếp nhận mà khách mang đồ tới: bấm nhận đồ rồi kiểm luôn
  const receive = () => { setBusy(true); api.put(`/api/orders/${id}/status?status=PENDING_PAYMENT`).then(setOrder).catch((e) => setError(e.message)).finally(() => setBusy(false)); };
  if (order.status !== 'PENDING_PAYMENT') return (
    <div className="page"><Alert type="info" showIcon message={order.status === 'PENDING' ? 'Đơn chưa nhận đồ. Khách đã mang đồ tới thì nhận đồ để kiểm.' : 'Đơn này đã kiểm đồ xong.'}
      action={<Flex gap={8} wrap>
        {order.status === 'PENDING' && <Button type="primary" loading={busy} onClick={receive}>{order.isPickup ? 'Khách tự mang tới, kiểm luôn' : 'Đã nhận đồ, kiểm luôn'}</Button>}
        <Button onClick={() => navigate(`${base}/don-hang/${id}`)}>Về chi tiết đơn</Button>
      </Flex>} /></div>
  );
  const intake = order.images.filter((im) => im.stage !== 'PACKED');

  // Giá trị đang hiển thị của 1 món = bản đã sửa (nếu có) hoặc bản gốc
  const valueOf = (it) => ({ quantity: it.quantity, itemCondition: it.itemCondition || '', ...edits[it.detailId] });
  const setEdit = (it, patch) => setEdits({ ...edits, [it.detailId]: { ...valueOf(it), ...patch } });
  const toggleTag = (it, tag) => {
    const parts = valueOf(it).itemCondition.split(', ').filter(Boolean);
    const next = parts.includes(tag) ? parts.filter((p) => p !== tag) : [...parts, tag];
    setEdit(it, { itemCondition: next.join(', ') });
  };

  const hasUnsavedEdits = Object.keys(edits).length > 0;
  const phone = order.customerPhone || order.receiverPhone;

  // Chụp/chọn ảnh -> mở hộp xem trước, chờ nhập ghi chú. Trả false để Upload không tự gửi
  const pickPhoto = (file) => { readPhoto(file).then((src) => setPhoto({ src, note: '' })).catch(() => message.error('Không đọc được ảnh này.')); return false; };

  // Lưu ảnh tiếp nhận lên đơn
  async function savePhoto() {
    setBusy(true);
    try {
      setOrder(await api.post(`/api/orders/${id}/images`, { imgUrl: photo.src, note: photo.note }));
      setPhoto(null);
      message.success('Đã lưu ảnh');
    } catch (e) {
      message.error(e.message.includes('too long') ? 'Máy chủ chưa nhận được ảnh này (chỉ lưu đường dẫn ảnh ngắn).' : e.message);
    }
    setBusy(false);
  }

  const removePhoto = (imageId) => api.del(`/api/orders/${id}/images/${imageId}`).then(setOrder).catch((e) => message.error(e.message));

  // Lưu các món đã sửa, rồi chuyển đơn sang Đang giặt
  async function finish() {
    setBusy(true);
    try {
      for (const [detailId, v] of Object.entries(edits)) {
        const updated = await api.put(`/api/orders/${id}/details/${detailId}`, { quantity: Number(v.quantity), itemCondition: v.itemCondition });
        setOrder(updated);
        setEdits(current => {
          if (current[detailId] !== v) return current;
          const remaining = { ...current };
          delete remaining[detailId];
          return remaining;
        });
      }
      const saved = await api.put(`/api/orders/${id}/status?status=PROCESSING`);
      message.success(`${orderCode(order.id)} đã chuyển sang Đang giặt · Giá chính thức ${vnd(saved.totalPrice)}`);
      navigate(-1);   // về màn vừa mở Kiểm đồ (Kiểm đồ hôm nay, Chi tiết đơn hoặc Tạo đơn)
    } catch (e) {
      message.error(e.message);
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <PageHeader title={`Kiểm đồ ${orderCode(order.id)}`} sub={`${order.customerName} · SĐT ${phone}`}>
        <Button icon={<Icon name="back" size={16} />} onClick={() => navigate(-1)}>Quay lại</Button>
        <Button icon={<Icon name="phone" size={16} />} href={`tel:${phone}`}>Gọi khách</Button>
      </PageHeader>

      <div className="kd">
        <Flex vertical gap={16} style={{ minWidth: 0 }}>
          {/* Từng món: đếm/cân thực tế + tình trạng */}
          {order.items.map((it) => {
            const v = valueOf(it);
            const isKg = it.unit === 'KG';
            return (
              <Card key={it.detailId} title={it.serviceName} extra={<b>{vnd(Number(v.quantity || 0) * it.unitPrice)}</b>}>
                <Flex vertical gap={12}>
                  <Typography.Text type="secondary">Khách khai {qtyText(it.quantity, it.unit)} · {vnd(it.unitPrice)}/{unit(it.unit)}</Typography.Text>
                  <Flex vertical gap={4}>
                    <span className="lbl">{isKg ? 'Cân thực tế' : 'Số lượng thực tế'}</span>
                    <Stepper size="large" showStep={isKg} typing="blur" step={isKg ? 0.1 : 1} value={Number(v.quantity) || 0} unit={unit(it.unit)} rawUnit={it.unit}
                      label={isKg ? 'Cân thực tế' : 'Số lượng thực tế'} onChange={(q) => setEdit(it, { quantity: q })} />
                  </Flex>
                  <Flex vertical gap={6}>
                    <span className="lbl">Tình trạng lúc nhận</span>
                    <Flex wrap gap={8}>
                      {CONDITION_TAGS.map((tag) => (
                        <Tag.CheckableTag key={tag} className="kd-tag" checked={v.itemCondition.split(', ').includes(tag)} onChange={() => toggleTag(it, tag)}>{tag}</Tag.CheckableTag>
                      ))}
                    </Flex>
                    <Input size="large" maxLength={255} showCount value={v.itemCondition} onChange={(e) => setEdit(it, { itemCondition: e.target.value })} placeholder="Ghi thêm: vết ố ở tay áo…" />
                  </Flex>
                </Flex>
              </Card>
            );
          })}

          {/* Ảnh tiếp nhận của cả đơn: chụp xong mở hộp ghi chú */}
          <Card title={`Ảnh tiếp nhận · ${intake.length}`}
            extra={<Upload accept="image/*" capture="environment" showUploadList={false} beforeUpload={pickPhoto}>
              <Button type="primary" size="large" icon={<Icon name="camera" size={18} />}>Chụp ảnh</Button>
            </Upload>}>
            {intake.length === 0 ? <Empty text="Chưa có ảnh nào." /> : (
              <Image.PreviewGroup>
                <Flex gap={12} wrap>
                  {intake.map((im) => (
                    <Flex key={im.id} vertical gap={4} style={{ width: 130 }}>
                      <Image src={im.imgUrl} alt="Ảnh tiếp nhận" width={130} height={96} style={{ objectFit: 'cover', borderRadius: 8 }} />
                      <Flex gap={4} align="center">
                        <Typography.Text type="secondary" ellipsis={{ tooltip: im.note }} style={{ flex: 1, fontSize: 12 }}>{im.note}</Typography.Text>
                        <Popconfirm title="Xóa ảnh này?" okText="Xóa" cancelText="Hủy" okButtonProps={{ danger: true }} onConfirm={() => removePhoto(im.id)}>
                          <Button size="small" danger aria-label="Xóa ảnh" icon={<Icon name="trash" size={14} />} />
                        </Popconfirm>
                      </Flex>
                    </Flex>
                  ))}
                </Flex>
              </Image.PreviewGroup>
            )}
          </Card>
        </Flex>

        {/* Cột tóm tắt (màn hẹp: khung giá thành thanh dính dưới đáy) */}
        <aside className="kd-sum">
          <Card className="kd-bar" size="small">
            <Flex vertical gap={12}>
              <Flex align="center" gap={8}>
                <div style={{ flex: 1 }}>
                  <Typography.Text strong>Giá chính thức</Typography.Text>
                  {hasUnsavedEdits && <Typography.Text type="secondary" style={{ display: 'block', fontSize: 12 }}>
                    Giá đã lưu · có thay đổi chưa chốt
                  </Typography.Text>}
                </div>
                <strong className="total-big">{vnd(order.totalPrice)}</strong>
              </Flex>
              <Popconfirm title="Chốt kiểm đồ, chuyển đơn sang Đang giặt?" okText="Chốt" cancelText="Hủy" onConfirm={finish} disabled={order.items.length === 0}>
                <Button type="primary" size="large" block className="btn-action" loading={busy} disabled={order.items.length === 0}>
                  Xong kiểm đồ, sang Đang giặt
                </Button>
              </Popconfirm>
            </Flex>
          </Card>
          <Button size="large" type="dashed" block icon={<Icon name="plus" size={16} />} onClick={() => setExtraOpen(true)}>Thêm dịch vụ phát sinh</Button>
        </aside>
      </div>

      {/* Hộp xem trước ảnh vừa chụp + ghi chú */}
      <Modal open={!!photo} title="Lưu ảnh tiếp nhận" okText="Lưu ảnh" cancelText="Hủy" confirmLoading={busy} onOk={savePhoto} onCancel={() => setPhoto(null)} destroyOnHidden>
        {photo && (
          <Flex vertical gap={12}>
            <img src={photo.src} alt="Ảnh vừa chụp" style={{ maxHeight: 280, objectFit: 'contain', borderRadius: 8, background: '#EEF4FC' }} />
            <Input size="large" maxLength={255} showCount value={photo.note} onChange={(e) => setPhoto({ ...photo, note: e.target.value })} placeholder="Ghi chú lỗi vải, vết ố…" />
          </Flex>
        )}
      </Modal>

      {extraOpen && <ExtraModal order={order} phone={phone} services={services} onClose={() => setExtraOpen(false)} onAdded={(o) => { setOrder(o); setExtraOpen(false); }} />}
    </div>
  );
}

// Hộp thêm dịch vụ phát sinh (khách đã đồng ý qua điện thoại)
function ExtraModal({ order, phone, services, onClose, onAdded }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);

  const serviceId = Form.useWatch('serviceId', form);
  const svc = services.find((s) => s.id === serviceId);
  const u = svc?.unit === 'KG' ? 'KG' : 'ITEM';
  const { min, max } = QTY[u];

  const add = async ({ serviceId, quantity }) => {
    setBusy(true);
    try {
      onAdded(await api.post(`/api/orders/${order.id}/details`, { serviceId: Number(serviceId), quantity: chuanSoLuong(u, quantity), itemCondition: '' }));
      message.success('Đã thêm dịch vụ');
    } catch (e) { message.error(e.message); }
    setBusy(false);
  };

  return (
    <Modal open title="Thêm dịch vụ phát sinh" okText="Khách đồng ý, thêm" cancelText="Chưa gọi được" confirmLoading={busy}
      onOk={() => form.submit()} onCancel={onClose} destroyOnHidden>
      <Flex vertical gap={12} style={{ marginBottom: 14 }}>
        <Alert type="warning" showIcon message="Chỉ thêm khi khách đã đồng ý qua điện thoại." />
        <Button size="large" href={`tel:${phone}`} icon={<Icon name="phone" size={16} />}>Gọi {order.customerName} · {phone}</Button>
      </Flex>
      <Form form={form} layout="vertical" requiredMark={false} onFinish={add} initialValues={{ quantity: 1 }}>
        <Form.Item name="serviceId" label="Dịch vụ" rules={[{ required: true, message: 'Chọn 1 dịch vụ' }]}>
          {/* Danh sách bấm chọn thay ô tìm: điện thoại không phải bật bàn phím (ô tìm làm hộp bị văng trên điện thoại) */}
          <Radio.Group className="kd-svc" style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 240, overflowY: 'auto' }}
            options={services.map((s) => ({ value: s.id, label: <Flex justify="space-between" gap={8} style={{ width: '100%' }}><span>{s.name}</span><b>{vnd(s.price)}/{unit(s.unit)}</b></Flex> }))} />
        </Form.Item>
        <Form.Item name="quantity" label="Số lượng / số kg" rules={[{ required: true, type: 'number', min, max, message: u === 'KG' ? 'Từ 0,1 đến 100 kg' : 'Số nguyên từ 1 đến 100' }]} style={{ marginBottom: 0 }}>
          <InputNumber size="large" min={min} max={max} step={u === 'KG' ? 0.1 : 1} precision={u === 'KG' ? 1 : 0} inputMode={u === 'KG' ? 'decimal' : 'numeric'} style={{ width: 160 }} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
