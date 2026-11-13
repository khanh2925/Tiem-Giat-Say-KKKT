import { ORDER_STATUS, DELIVERY_STATUS, SUPPORT_STATUS, PAYMENT_STATUS } from '../../constants/status';
import Icon from './Icon';

// Nhãn trạng thái chuẩn WCAG AA: bắt buộc có cả chữ chú thích (Text label) và biểu tượng (Icon) đi kèm
// Không dùng màu sắc làm tín hiệu duy nhất, hỗ trợ người mù màu hoặc nhìn lướt nhanh.
export default function StatusChip({ status, type = 'order', label, icon, className = '' }) {
  let s = ORDER_STATUS[status];
  if (type === 'delivery') s = DELIVERY_STATUS[status] || s;
  if (type === 'support') s = SUPPORT_STATUS[status] || s;
  if (type === 'payment') s = PAYMENT_STATUS[status] || s;

  const displayLabel = label || s?.label || status;
  const chipCls = s?.cls || 'chip-gray';
  const iconName = icon || s?.icon || 'clock';

  return (
    <span className={`chip ${chipCls} ${className}`} role="status">
      <Icon name={iconName} size={13} stroke={2.2} />
      <span>{displayLabel}</span>
    </span>
  );
}
