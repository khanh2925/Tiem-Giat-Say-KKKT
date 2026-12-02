import { useState } from 'react';
import { Alert, App, Button, Checkbox, Flex, Form, Input, List, Modal, Select, Steps, Typography } from 'antd';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { Empty, TotalRow } from '../../components/common/ui';
import { api } from '../../services/api';
import { vnd, orderCode, dateTime, qtyText } from '../../utils/format';
import './KhachTrang.css';

// Mảnh giao diện dùng chung cho các màn khách, để các màn cùng một kiểu.
const { Text } = Typography;

// Nút quay lại danh sách (chỉ hiện trên điện thoại, đặt đầu tiêu đề khung chi tiết)
export function BackButton({ onClick }) {
  return <Button className="kh-back" size="small" aria-label="Quay lại danh sách" icon={<Icon name="back" size={16} />} onClick={onClick} />;
}

// Tiêu đề khung đơn: (nút quay lại) mã đơn + trạng thái
export function OrderTitle({ order, onBack }) {
  return (
    <Flex align="center" gap={8}>
      {onBack && <BackButton onClick={onBack} />}
      <span className="mono">{orderCode(order.id)}</span>
      <StatusChip status={order.status} />
    </Flex>
  );
}

// Dòng nhãn bên trái, giá trị bên phải
export function SumRow({ label, children }) {
  return <Flex justify="space-between" gap={12}><Text type="secondary">{label}</Text><span style={{ textAlign: 'right' }}>{children}</span></Flex>;
}

// Danh sách bên trái (Đơn của tôi, Hỗ trợ, Đánh giá): bấm một dòng để xem chi tiết bên phải
export function PickList({ items, activeId, onPick, empty, render }) {
  return (
    <List dataSource={items} locale={{ emptyText: <Empty text={empty} /> }} renderItem={x => (
      <List.Item key={x.id} role="button" tabIndex={0} onClick={() => onPick(x.id)} onKeyDown={e => e.key === 'Enter' && onPick(x.id)}
        style={{ display: 'block', padding: '12px 20px', cursor: 'pointer', background: x.id === activeId ? '#EEF4FC' : undefined }}>
        {render(x)}
      </List.Item>
    )} />
  );
}

const STEPS = ['Đã đặt lịch', 'Đã nhận đồ', 'Đang giặt', 'Sẵn sàng giao', 'Hoàn tất'];
// Trạng thái -> bước hiện tại trên thanh tiến trình (5 = xong hết); đơn hủy / giao thất bại thì không có
const STEP_OF = { PENDING: 0, PENDING_PAYMENT: 1, PROCESSING: 2, READY_FOR_PICKUP: 3, DELIVERING: 3, SHIPPED: 4, COMPLETED: 5 };
const ALERT = { COMPLETED: 'success', FAILED: 'warning', CANCELLED: 'error' };
// Câu thông báo lớn theo trạng thái
const HEADLINE = {
  PENDING: ['Tiệm đã nhận lịch của bạn', 'Shipper sẽ tới lấy đồ theo lịch hẹn và gọi trước khi tới.'],
  PENDING_PAYMENT: ['Tiệm đã nhận đồ', 'Tiệm đang cân, đếm và chụp ảnh đồ để chốt giá chính thức. Bạn trả tiền khi nhận lại đồ.'],
  PROCESSING: ['Đồ của bạn đang được giặt', 'Tiệm sẽ báo khi đồ sẵn sàng giao lại.'],
  READY_FOR_PICKUP: ['Đồ đã giặt xong', 'Tiệm sẽ giao lại cho bạn hoặc bạn ghé quầy nhận.'],
  DELIVERING: ['Shipper đang giao đồ cho bạn', 'Shipper sẽ gọi trước khi tới.'],
  SHIPPED: ['Đã giao đồ', 'Thanh toán bằng tiền mặt hoặc PayOS để hoàn tất đơn.'],
  COMPLETED: ['Đơn đã hoàn thành', 'Cảm ơn bạn đã dùng dịch vụ!'],
  FAILED: ['Giao không thành công', 'Đồ đã mang về tiệm, tiệm sẽ gọi hẹn ca giao lại. Giao hụt lần 2 thì bạn tới quầy nhận.'],
  CANCELLED: ['Đơn đã hủy', 'Đơn này không còn được xử lý.']
};

// Câu báo theo trạng thái + thanh tiến trình đơn
export function OrderProgress({ order }) {
  const step = STEP_OF[order.status];
  let [headline, sub] = HEADLINE[order.status] || [order.status, ''];
  // Đơn tự mang tới tiệm thì không có shipper tới lấy
  if (order.status === 'PENDING' && !order.isPickup) sub = 'Bạn mang đồ tới tiệm theo giờ đã hẹn, tiệm sẽ cân và chốt giá khi nhận.';
  // Giặt xong: giao tận nhà hay tự tới lấy
  if (order.status === 'READY_FOR_PICKUP') sub = order.isDelivery && order.receiverStreet ? 'Shipper sẽ giao theo giờ hẹn và gọi trước khi tới.' : 'Bạn ghé quầy nhận đồ và trả tiền.';
  // Mốc thời gian có trong dữ liệu: ngày nhận đồ, ngày trả đồ
  const stepTime = ['', dateTime(order.receivedDate), '', '', dateTime(order.returnedDate)];
  return (
    <>
      <Alert showIcon type={ALERT[order.status] || 'info'} message={<b>{headline}</b>} description={sub} />
      {step !== undefined && <Steps size="small" labelPlacement="vertical" current={step} items={STEPS.map((title, i) => ({ title, description: stepTime[i] }))} />}
    </>
  );
}

// Các món đã gửi + phí + tổng. Đơn chưa cân (PENDING) thì là giá tạm tính
export function OrderLines({ order, paid }) {
  return (
    <Flex vertical gap={10}>
      {order.items.length === 0 && <Text type="secondary">Tiệm sẽ cân, đếm và ghi món khi nhận đồ.</Text>}
      {order.items.map(i => (
        <Flex key={i.detailId} gap={12} align="baseline">
          <span style={{ flex: 1, minWidth: 0 }}>
            {i.serviceName}
            {i.itemCondition && <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>Kiểm đồ: {i.itemCondition}</Text>}
          </span>
          <Text type="secondary">× {qtyText(i.quantity, i.unit)}</Text>
          {!order.masked && <b style={{ minWidth: 88, textAlign: 'right' }}>{vnd(i.subtotal)}</b>}
        </Flex>
      ))}
      {/* Tra cứu công khai: backend đã bỏ số tiền, chỉ chủ đơn đăng nhập mới xem */}
      {order.masked ? <Text type="secondary">Số tiền chỉ hiện khi bạn đăng nhập tài khoản đặt đơn.</Text> : <>
      <SumRow label="Phí giao nhận">{vnd(order.shippingFee)}</SumRow>
      {order.discountAmount > 0 && (
        <SumRow label={'Khuyến mãi' + (order.promotionName ? ` (${order.promotionName})` : '')}><Text type="success" strong>−{vnd(order.discountAmount)}</Text></SumRow>
      )}
      <TotalRow label={paid ? 'Đã thanh toán' : 'Tổng'} amount={order.totalPrice} tentative={order.status === 'PENDING'} />
      </>}
    </Flex>
  );
}

// Hộp thêm địa chỉ giao nhận: POST /api/customers/{id}/addresses. withDefault: có ô "đặt làm mặc định" (màn Tài khoản)
export function AddressModal({ customerId, areas, initial, withDefault, onClose, onSaved }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  const save = async (v) => {
    setSaving(true);
    try {
      const body = { address: v.address.trim(), deliveryAreaId: v.deliveryAreaId, ...(withDefault && { isDefault: !!v.isDefault }) };
      onSaved(await api.post(`/api/customers/${customerId}/addresses`, body));
    } catch (e) { message.error(e.message); }
    setSaving(false);
  };

  return (
    <Modal open title="Thêm địa chỉ giao nhận" okText="Lưu" cancelText="Hủy" confirmLoading={saving} onCancel={onClose} onOk={() => form.submit()} destroyOnHidden>
      <Form form={form} layout="vertical" requiredMark={false} onFinish={save} initialValues={initial}>
        <Form.Item name="deliveryAreaId" label="Khu vực giao nhận" rules={[{ required: true, message: 'Chọn khu vực giao nhận' }]}>
          <Select placeholder="Chọn phường / khu vực" options={areas.map(a => ({ value: a.id, label: `${a.name} · ${vnd(a.feePerTurn)}/lượt` }))} />
        </Form.Item>
        <Form.Item name="address" label="Số nhà, tên đường" rules={[{ required: true, whitespace: true, message: 'Nhập số nhà, tên đường' }]}>
          <Input placeholder="VD: 18 Quang Trung, Phường 10" autoComplete="street-address" />
        </Form.Item>
        {withDefault && (
          <Form.Item name="isDefault" valuePropName="checked" style={{ marginBottom: 0 }}>
            <Checkbox>Đặt làm địa chỉ nhận/giao đồ mặc định</Checkbox>
          </Form.Item>
        )}
      </Form>
    </Modal>
  );
}
