import { ORDER_STATUS } from '../../constants/status';

// Nhãn trạng thái đơn có màu: <StatusChip status="PROCESSING" />
export default function StatusChip({ status }) {
  const s = ORDER_STATUS[status] || { label: status, cls: 'chip-gray' };
  return <span className={'chip ' + s.cls}>{s.label}</span>;
}
