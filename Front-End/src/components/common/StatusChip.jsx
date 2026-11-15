import { Tag } from 'antd';
import { ORDER_STATUS, DELIVERY_STATUS, SUPPORT_STATUS, PAYMENT_STATUS } from '../../constants/status';
import Icon from './Icon';

// Màu Ant Design cho từng nhóm trạng thái (cls trong constants/status.js)
const COLOR = { 'st-pending': 'gold', 'st-process': 'blue', 'st-ready': 'purple', 'st-ship': 'cyan', 'st-done': 'green', 'st-fail': 'red', 'chip-gray': 'default' };

// Nhãn trạng thái: luôn có cả icon và chữ, không dùng màu làm tín hiệu duy nhất
export default function StatusChip({ status, type = 'order', label, icon }) {
  const map = { order: ORDER_STATUS, delivery: DELIVERY_STATUS, support: SUPPORT_STATUS, payment: PAYMENT_STATUS }[type];
  const s = map[status] || ORDER_STATUS[status];
  return (
    <Tag color={COLOR[s?.cls] || 'default'} icon={<Icon name={icon || s?.icon || 'clock'} size={13} />} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginInlineEnd: 0 }}>
      {label || s?.label || status}
    </Tag>
  );
}
