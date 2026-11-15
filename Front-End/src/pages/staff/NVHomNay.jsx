import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { App, Button, Card, Flex, Typography } from 'antd';
import { api } from '../../services/api';
import { useBase } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { PageHeader, Tabs, SearchBox, Loading, Empty, ErrorBox } from '../../components/common/ui';
import { orderCode, dateTime, shipText, unit } from '../../utils/format';
import './NhanVien.css';

// 3 nhóm việc của nhân viên quầy, mỗi nhóm ứng với các trạng thái đơn
const TABS = [
  { key: 'CHECK', label: 'Chờ kiểm', statuses: ['PENDING', 'PENDING_PAYMENT'] },
  { key: 'WASH', label: 'Đang giặt', statuses: ['PROCESSING'] },
  { key: 'READY', label: 'Sẵn sàng', statuses: ['READY_FOR_PICKUP'] }
];

// "Áo vest ×1 món, Giặt sấy ×3,5 kg" (số lượng/kg, không phải tiền)
const itemsText = (items) => items.map((i) => `${i.serviceName} ×${i.quantity.toLocaleString('vi-VN')} ${unit(i.unit)}`).join(', ');

export default function NVHomNay() {
  const base = useBase();   // '/admin' hoặc '/employee'
  const navigate = useNavigate();
  const location = useLocation();
  const { message } = App.useApp();
  const [orders, setOrders] = useState([]);
  const [tab, setTab] = useState('CHECK');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Tải toàn bộ đơn 1 lần rồi chia nhóm ở máy
  const load = () => api.get('/api/orders').then(setOrders).catch((e) => setError(e.message)).finally(() => setLoading(false));
  useEffect(() => {
    load();
    if (location.state?.msg) message.success(location.state.msg); // lời báo từ màn Kiểm đồ
  }, []);

  // Chuyển đơn sang trạng thái kế tiếp
  const changeStatus = (order, status, msg) => api.put(`/api/orders/${order.id}/status?status=${status}`)
    .then(() => { message.success(`${orderCode(order.id)}: ${msg}`); load(); })
    .catch((e) => message.error(e.message));

  // Lọc theo tab và theo ô tìm (mã đơn, tên, SĐT)
  const keyword = q.trim().toLowerCase();
  const matches = (o) => !keyword || [orderCode(o.id), o.customerName, o.customerPhone].some((s) => (s || '').toLowerCase().includes(keyword));
  const current = TABS.find((t) => t.key === tab);
  const list = orders.filter((o) => current.statuses.includes(o.status) && matches(o));
  const tabItems = TABS.map((t) => ({ ...t, count: orders.filter((o) => t.statuses.includes(o.status)).length }));
  const today = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' });

  return (
    <div className="page">
      <PageHeader title="Kiểm đồ hôm nay" sub={today} onRefresh={load} />

      <Flex wrap gap={12} justify="space-between">
        <Tabs items={tabItems} value={tab} onChange={setTab} />
        <SearchBox value={q} onChange={setQ} placeholder="Mã đơn, tên hoặc SĐT khách" style={{ width: 300, maxWidth: '100%' }} />
      </Flex>

      {loading ? <Loading /> : <ErrorBox text={error} />}
      {!loading && !error && (
        <div className="kd-grid">
          {list.length === 0 && (
            <Card style={{ gridColumn: '1 / -1' }}>
              <Empty text={keyword ? `Không có đơn khớp “${q}”.` : 'Không có đơn nào ở mục này.'}>
                {keyword && <Button onClick={() => setQ('')}>Xóa tìm kiếm</Button>}
              </Empty>
            </Card>
          )}

          {/* Thẻ đơn: mã + trạng thái ở tiêu đề, nút thao tác dưới đáy thẻ */}
          {list.map((o) => (
            <Card key={o.id} hoverable size="small" title={<span className="code">{orderCode(o.id)}</span>} extra={<StatusChip status={o.status} />}>
              <div>
                <Typography.Text strong style={{ fontSize: 16 }}>{o.customerName || o.receiverName}</Typography.Text>
                <Typography.Paragraph type="secondary" style={{ margin: 0 }}>{itemsText(o.items)}</Typography.Paragraph>
              </div>
              <Flex gap={8} align="flex-start">
                <Icon name={o.receiverStreet ? 'map' : 'store'} size={15} />
                <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                  {shipText(o)}{o.receiverStreet && ` · ${o.receiverStreet}`}
                  {o.receivedDate && ` · nhận ${dateTime(o.receivedDate)}`}
                </Typography.Text>
              </Flex>
              <Flex gap={8} align="center" className="kd-actions">
                <Button size="large" href={`tel:${o.customerPhone || o.receiverPhone}`} aria-label="Gọi khách" icon={<Icon name="phone" size={18} />} />
                {tab === 'CHECK' && (
                  <Button size="large" type="primary" onClick={() => navigate(`${base}/kiem-do/${o.id}`)}>Bắt đầu kiểm đồ <Icon name="next" size={16} /></Button>
                )}
                {tab === 'WASH' && (
                  <Button size="large" type="primary" onClick={() => changeStatus(o, 'READY_FOR_PICKUP', 'đã giặt xong, chờ trả')}>Giặt xong, sẵn sàng trả</Button>
                )}
                {tab === 'READY' && ((o.isDelivery ?? o.isPickup) && o.receiverStreet
                  ? <Typography.Text type="secondary">Chờ shipper giao tận nhà</Typography.Text>
                  : <Button size="large" type="primary" onClick={() => navigate(`${base}/don-hang/${o.id}`)}>Thu tiền, trả đồ <Icon name="next" size={16} /></Button>
                )}
              </Flex>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
