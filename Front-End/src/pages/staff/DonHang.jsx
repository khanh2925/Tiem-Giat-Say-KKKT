import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { App, Badge, Button, Card, Flex, Segmented, Table, Tag, Typography } from 'antd';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { PageHeader, Tabs, SearchBox, Loading, ErrorBox, FULL_H } from '../../components/common/ui';
import { api } from '../../services/api';
import { ORDER_STATUS, ORDER_STATUS_KEYS } from '../../constants/status';
import { vnd, orderCode, dateTime, shipText } from '../../utils/format';
import { useBase } from '../../context/AuthContext';

// Nút bước tiếp theo (chỉ đi tới, không nhảy cóc): có "to" thì đổi trạng thái ngay, không thì mở chi tiết đơn
const NEXT_ACTION = {
  PENDING: { label: 'Kiểm đồ' },
  PENDING_PAYMENT: { label: 'Chốt giá' },
  PROCESSING: { label: 'Báo giặt xong', to: 'READY_FOR_PICKUP' },
  READY_FOR_PICKUP: { label: 'Trả đồ, thu tiền' },
  DELIVERING: { label: 'Theo dõi' },   // shipper xác nhận chuyển khoản thì đơn tự hoàn tất
  SHIPPED: { label: 'Thu tiền' },      // đã giao nhưng chưa thu: mở chi tiết để thu
  FAILED: { label: 'Hẹn giao lại', to: 'READY_FOR_PICKUP' }
};
// Các cột của bảng điều phối (đơn còn đang chạy)
const BOARD_COLUMNS = ['PENDING', 'PENDING_PAYMENT', 'PROCESSING', 'READY_FOR_PICKUP', 'DELIVERING', 'SHIPPED', 'FAILED'];
const SIDE_COLUMNS = ['SHIPPED', 'FAILED'];   // cột phụ (đã giao chưa thu tiền, giao thất bại): chỉ hiện khi có đơn

// Bỏ dấu, viết thường để tìm "bich" ra "Bích"
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[\s-]/g, '');
const itemsText = (o) => (o.items || []).map(i => `${i.serviceName} ×${i.quantity}`).join(', ');
// Nhãn cách gửi / nhận đồ của đơn
// R15: đồ giặt xong nằm ở tiệm quá 30 ngày -> nhắc nhân viên gọi khách tới lấy
const holdTag = (o) => o.overdue && <Tag color="error" bordered={false} style={{ marginTop: 4 }}>Quá hạn giữ đồ · {o.waitingDays} ngày</Tag>;
const shipTag = (o) => <Tag bordered={false} icon={<Icon name={o.isPickup || o.isDelivery ? 'truck' : 'store'} size={12} />} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 4 }}>{shipText(o)}</Tag>;

export default function DonHang() {
  const base = useBase();   // '/admin' hoặc '/employee'
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [keyword, setKeyword] = useState('');
  const [tab, setTab] = useState('ALL');
  const [view, setView] = useState('list'); // 'list' | 'board'

  // Tải danh sách đơn, mới nhất lên đầu
  const load = () => api.get('/api/orders')
    .then(list => setOrders(list.sort((a, b) => b.id - a.id)))
    .catch(e => setError(e.message))
    .finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  // Đổi trạng thái 1 đơn rồi thay dòng đó trong danh sách
  const changeStatus = async (order, status) => {
    try {
      const updated = await api.put(`/api/orders/${order.id}/status?status=${status}`);
      setOrders(orders.map(o => (o.id === order.id ? updated : o)));
      message.success(`${orderCode(order.id)} → ${ORDER_STATUS[status].label}`);
    } catch (e) { message.error(e.message); }
  };

  // Lọc theo ô tìm (mã / tên / SĐT), rồi theo tab trạng thái
  const q = norm(keyword);
  const found = orders.filter(o => !q || norm(orderCode(o.id) + o.id + o.customerName + o.customerPhone).includes(q));
  const boardCols = BOARD_COLUMNS.filter(st => !SIDE_COLUMNS.includes(st) || found.some(o => o.status === st));
  const rows = found.filter(o => tab === 'ALL' || o.status === tab);
  const tabs = [{ key: 'ALL', label: 'Tất cả', count: found.length }]
    .concat(ORDER_STATUS_KEYS.map(k => ({ key: k, label: ORDER_STATUS[k].label, count: found.filter(o => o.status === k).length })));
  const openDetail = (o) => navigate(`${base}/don-hang/${o.id}`);

  const columns = [
    { title: 'Mã đơn', width: 190, render: (o) => <><Typography.Text strong className="mono">{orderCode(o.id)}</Typography.Text><br />{shipTag(o)}</> },
    { title: 'Khách hàng', width: 190, render: (o) => <><Typography.Text strong>{o.customerName}</Typography.Text><br /><Typography.Text type="secondary" style={{ fontSize: 12.5 }}>{o.customerPhone}</Typography.Text></> },
    { title: 'Đồ gửi', render: (o) => <Typography.Paragraph type="secondary" ellipsis={{ rows: 2 }} style={{ margin: 0 }}>{itemsText(o)}</Typography.Paragraph> },
    { title: 'Trạng thái', width: 190, render: (o) => <><StatusChip status={o.status} />{holdTag(o)}<br /><Typography.Text type="secondary" style={{ fontSize: 12.5 }}>{o.receivedDate ? 'Nhận ' + dateTime(o.receivedDate) : 'Chưa nhận đồ'}</Typography.Text></> },
    { title: 'Tổng tiền', align: 'right', width: 120, render: (o) => <b>{vnd(o.totalPrice)}</b> },
    { align: 'right', width: 160, render: (o) => {
      // Đơn giặt xong mà hẹn giao tận nhà: chờ shipper, không phải trả tại quầy
      const action = o.status === 'READY_FOR_PICKUP' && o.isDelivery && o.receiverStreet ? { label: 'Chờ shipper giao' } : NEXT_ACTION[o.status];
      return action && <Button size="small" onClick={e => { e.stopPropagation(); action.to ? changeStatus(o, action.to) : openDetail(o); }}>{action.label}</Button>;
    } }
  ];

  return (
    <div className="page">
      <PageHeader title="Đơn hàng" onRefresh={load}>
        <SearchBox value={keyword} onChange={setKeyword} placeholder="Mã đơn, tên hoặc SĐT khách" />
        <Segmented value={view} onChange={setView} options={[
          { value: 'list', label: 'Danh sách', icon: <Icon name="orders" size={15} /> },
          { value: 'board', label: 'Bảng điều phối', icon: <Icon name="chart" size={15} /> }
        ]} />
        <Button type="primary" icon={<Icon name="plus" />} onClick={() => navigate(base + '/tao-don')}>Tạo đơn</Button>
      </PageHeader>
      <ErrorBox text={error} />

      {/* Kiểu danh sách: tab trạng thái có số, bảng cuộn trong khung */}
      {view === 'list' && <>
        <Card title={<Tabs items={tabs} value={tab} onChange={setTab} />} style={{ height: FULL_H, overflow: 'hidden' }} styles={{ body: { padding: 0 } }}>
          <Table rowKey="id" size="middle" loading={loading} columns={columns} dataSource={rows} pagination={false}
            scroll={{ x: 1000, y: 'calc(100dvh - 300px)' }} locale={{ emptyText: keyword ? `Không có kết quả cho “${keyword}”.` : 'Chưa có đơn nào.' }}
            onRow={(o) => ({ onClick: () => openDetail(o), style: { cursor: 'pointer' } })}
            footer={() => <Flex justify="flex-end" gap={6}>Tổng giá trị: <b>{vnd(rows.reduce((sum, o) => sum + o.totalPrice, 0))}</b></Flex>} />
        </Card>
      </>}

      {/* Kiểu bảng điều phối: mỗi trạng thái 1 cột, cột cao bằng nhau, thẻ đơn cuộn trong cột */}
      {view === 'board' && loading && <Loading />}
      {view === 'board' && !loading && (
        <Flex gap={12} style={{ height: FULL_H, overflowX: 'auto' }}>
          {boardCols.map(status => {
            const cards = found.filter(o => o.status === status);
            return (
              <Card key={status} size="small" title={<StatusChip status={status} />} extra={<Badge count={cards.length} showZero color="#E2E7EE" style={{ color: '#4B5565' }} />}
                style={{ flex: '1 0 190px', display: 'flex', flexDirection: 'column' }} styles={{ body: { flex: 1, overflowY: 'auto', padding: 8 } }}>
                <Flex vertical gap={8}>
                  {cards.length === 0 && <Typography.Text type="secondary" style={{ textAlign: 'center', padding: 16 }}>Trống</Typography.Text>}
                  {cards.map(o => (
                    <Card key={o.id} size="small" hoverable onClick={() => openDetail(o)}>
                      <Typography.Text strong className="mono">{orderCode(o.id)}</Typography.Text>
                      <div><Typography.Text strong>{o.customerName}</Typography.Text></div>
                      <Typography.Paragraph type="secondary" ellipsis={{ rows: 2 }} style={{ margin: 0, fontSize: 12.5 }}>{itemsText(o)}</Typography.Paragraph>
                      {shipTag(o)} {holdTag(o)}
                      <Flex justify="space-between" align="baseline" style={{ marginTop: 6 }}>
                        <Typography.Text type="secondary" style={{ fontSize: 12 }}>{dateTime(o.receivedDate)}</Typography.Text><b>{vnd(o.totalPrice)}</b>
                      </Flex>
                    </Card>
                  ))}
                </Flex>
              </Card>
            );
          })}
        </Flex>
      )}
    </div>
  );
}
