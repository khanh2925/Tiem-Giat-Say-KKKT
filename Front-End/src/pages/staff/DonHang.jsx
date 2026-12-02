import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { App, Badge, Button, Card, Checkbox, DatePicker, Flex, Segmented, Select, Table, Tag, Typography } from 'antd';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { PageHeader, Tabs, SearchBox, Loading, Empty, ErrorBox, FULL_H } from '../../components/common/ui';
import { api } from '../../services/api';
import { ORDER_STATUS } from '../../constants/status';
import { vnd, orderCode, dateTime, receivedInRange, shipText, qtyText } from '../../utils/format';
import { useBase } from '../../context/AuthContext';
import './NhanVien.css';

// 5 nhóm thay cho 10 trạng thái: nhân viên chỉ cần biết đơn đang ở khâu nào. Mở màn là "Đang xử lý"
const GROUPS = [
  { key: 'DOING', label: 'Đang xử lý', statuses: ['PENDING', 'PENDING_PAYMENT', 'PROCESSING'] },
  { key: 'RETURN', label: 'Chờ trả', statuses: ['READY_FOR_PICKUP', 'DELIVERING', 'SHIPPED', 'FAILED'] },
  { key: 'DONE', label: 'Hoàn tất', statuses: ['COMPLETED'] },
  { key: 'CANCELLED', label: 'Đã hủy', statuses: ['CANCELLED'] },
  { key: 'ALL', label: 'Tất cả' }
];
const inGroup = (o, g) => !g.statuses || g.statuses.includes(o.status);

// Sắp xếp theo ưu tiên. Ngày hẹn = ngày shipper tới lấy (đơn chờ tiếp nhận) hoặc ngày giao lại
const appointment = (o) => String((o.status === 'PENDING' ? o.pickupDate : o.returnDate) || '9999');
const SORTS = {
  NEW: { label: 'Mới nhất', fn: (a, b) => b.id - a.id },
  OLD: { label: 'Chờ lâu nhất', fn: (a, b) => (b.waitingDays ?? -1) - (a.waitingDays ?? -1) || a.id - b.id },
  APPT: { label: 'Hẹn sớm nhất', fn: (a, b) => appointment(a).localeCompare(appointment(b)) || a.id - b.id }
};

// Việc tiếp theo của 1 đơn (dùng chung cho Danh sách và Thẻ):
//   to: đổi trạng thái ngay · go: mở màn kiểm đồ · wait: chỉ là chữ báo đang chờ shipper · còn lại: mở chi tiết đơn
const nextAction = (o) => {
  switch (o.status) {
    case 'PENDING': return o.isPickup ? { label: 'Chờ shipper lấy', wait: true } : { label: 'Kiểm đồ', go: 'kiem-do' };
    case 'PENDING_PAYMENT': return { label: 'Kiểm đồ', go: 'kiem-do' };
    case 'PROCESSING': return { label: 'Giặt xong', to: 'READY_FOR_PICKUP' };
    case 'READY_FOR_PICKUP': return o.isDelivery && o.receiverStreet ? { label: 'Chờ shipper giao', wait: true } : { label: 'Trả đồ, thu tiền' };
    case 'DELIVERING': return { label: 'Theo dõi' };   // shipper xác nhận chuyển khoản thì đơn tự hoàn tất
    case 'SHIPPED': return { label: 'Thu tiền' };       // đã giao nhưng chưa thu
    case 'FAILED': return { label: 'Hẹn giao lại', to: 'READY_FOR_PICKUP' };
    default: return null;
  }
};

// Các cột của bảng điều phối (đơn còn đang chạy)
const BOARD_COLUMNS = ['PENDING', 'PENDING_PAYMENT', 'PROCESSING', 'READY_FOR_PICKUP', 'DELIVERING', 'SHIPPED', 'FAILED'];
const SIDE_COLUMNS = ['SHIPPED', 'FAILED'];   // cột phụ (đã giao chưa thu tiền, giao thất bại): chỉ hiện khi có đơn

// Bỏ dấu, viết thường để tìm "bich" ra "Bích"
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[\s-]/g, '');
const itemsText = (o) => (o.items || []).map(i => `${i.serviceName} × ${qtyText(i.quantity, i.unit)}`).join(', ');
// R15: đồ giặt xong nằm ở tiệm quá 30 ngày -> nhắc nhân viên gọi khách tới lấy
// Giao hụt 2 lần: đơn đã thôi giao tận nhà, lẫn với đơn "Tự tới lấy" thường -> nhắc gọi khách tới quầy
const holdTag = (o) => <>
  {o.failedReturns >= 1 && <Tag color="warning" bordered={false} style={{ marginTop: 4 }}>
    Đã giao hụt {o.failedReturns} lần{o.failedReturns >= 2 && o.status === 'READY_FOR_PICKUP' && !(o.isDelivery ?? o.isPickup) ? ' · gọi khách tới lấy' : ''}
  </Tag>}
  {o.overdue && <Tag color="error" bordered={false} style={{ marginTop: 4 }}>Quá hạn giữ đồ · {o.waitingDays} ngày</Tag>}
</>;
// Nhãn cách gửi / nhận đồ của đơn (thẻ ở bảng điều phối)
const shipTag = (o) => <Tag bordered={false} icon={<Icon name={o.isPickup || o.isDelivery ? 'truck' : 'store'} size={12} />} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 4 }}>{shipText(o)}</Tag>;
// Cách gửi / nhận đồ dạng 1 dòng chữ có icon (cột của danh sách)
const shipLine = (o) => <Flex align="center" gap={6} style={{ whiteSpace: 'nowrap' }}><Icon name={o.isPickup || o.isDelivery ? 'truck' : 'store'} size={15} />{shipText(o)}</Flex>;

export default function DonHang() {
  const base = useBase();   // '/admin' hoặc '/employee'
  const navigate = useNavigate();
  const { message, modal } = App.useApp();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [keyword, setKeyword] = useState('');
  const [receivedRange, setReceivedRange] = useState(null);
  const [sort, setSort] = useState('NEW');
  const [picked, setPicked] = useState([]);   // trạng thái được tích trong nhóm đang xem (rỗng = mọi trạng thái)
  const [busyIds, setBusyIds] = useState({});
  // Kiểu xem + nhóm lưu trên đường dẫn: kiểm đồ xong bấm Quay lại vẫn về đúng chỗ. Điện thoại mặc định xem dạng thẻ
  const [params, setParams] = useSearchParams();
  const view = params.get('view') || (window.matchMedia('(max-width: 760px)').matches ? 'cards' : 'list');
  const tab = params.get('tab') || 'DOING';
  const setParam = (key, value) => setParams(p => { p.set(key, value); return p; }, { replace: true });

  const load = () => api.get('/api/orders')
    .then(list => { setOrders(list); setError(''); })
    .catch(e => { setError(e.message); return false; })
    .finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  // Đổi trạng thái 1 đơn rồi thay dòng đó trong danh sách
  const changeStatus = async (order, status) => {
    if (busyIds[order.id]) return;
    setBusyIds(m => ({ ...m, [order.id]: true }));
    try {
      const updated = await api.put(`/api/orders/${order.id}/status?status=${status}`);
      setOrders(prev => prev.map(o => (o.id === order.id ? updated : o)));
      message.success(`${orderCode(order.id)} → ${ORDER_STATUS[status].label}`);
    } catch (e) { message.error(e.message); }
    finally { setBusyIds(m => { const n = { ...m }; delete n[order.id]; return n; }); }
  };

  // Lọc theo ô tìm (mã / tên / SĐT), theo nhóm, rồi sắp xếp theo ưu tiên
  const q = norm(keyword);
  const from = receivedRange?.[0]?.format('YYYY-MM-DD');
  const to = receivedRange?.[1]?.format('YYYY-MM-DD');
  const found = orders.filter(o => receivedInRange(o.receivedDate, from, to) &&
    (!q || norm(orderCode(o.id) + o.id + o.customerName + o.customerPhone).includes(q)));
  const boardCols = BOARD_COLUMNS.filter(st => !SIDE_COLUMNS.includes(st) || found.some(o => o.status === st));
  const group = GROUPS.find(g => g.key === tab);
  const inTab = found.filter(o => inGroup(o, group));
  const rows = inTab.filter(o => !picked.length || picked.includes(o.status)).sort(SORTS[sort].fn);
  const changeTab = (v) => { setPicked([]); setParam('tab', v); };
  const tabs = GROUPS.map(g => ({ key: g.key, label: g.label, count: found.filter(o => inGroup(o, g)).length }));
  const openDetail = (o) => navigate(`${base}/don-hang/${o.id}`);
  const emptyText = keyword ? `Không có kết quả cho “${keyword}”.` : 'Không có đơn nào ở mục này.';

  // Đổi trạng thái là việc không quay lại được: hỏi lại trước
  const askStatus = (o, to) => modal.confirm({
    title: `Chuyển ${orderCode(o.id)} sang "${ORDER_STATUS[to].label}"?`,
    content: o.customerName || o.receiverName, okText: 'Đồng ý', cancelText: 'Hủy',
    onOk: () => changeStatus(o, to)
  });

  // Nút việc tiếp theo; size 'large' cho dạng thẻ (bấm bằng tay trên điện thoại)
  const actionButton = (o, size = 'small') => {
    const a = nextAction(o);
    if (!a) return null;
    if (a.wait) return <Typography.Text type="secondary">{a.label}</Typography.Text>;
    const run = (e) => { e.stopPropagation(); a.to ? askStatus(o, a.to) : a.go ? navigate(`${base}/${a.go}/${o.id}`) : openDetail(o); };
    const busy = !!busyIds[o.id];
    return <Button size={size} type={size === 'large' ? 'primary' : 'default'} block={size !== 'large'} loading={busy} disabled={busy} onClick={run}>{a.label}</Button>;
  };

  // Mỗi đơn 1 dòng: SĐT, giờ nhận xem ở chi tiết đơn (ô tìm vẫn tìm được theo SĐT)
  const columns = [
    { title: 'Mã đơn', width: 110, render: (o) => <Typography.Text strong className="mono">{orderCode(o.id)}</Typography.Text> },
    { title: 'Khách hàng', width: 180, ellipsis: true, render: (o) => <Typography.Text strong>{o.customerName}</Typography.Text> },
    { title: 'Đồ gửi', width: 280, ellipsis: true, render: (o) => itemsText(o) },
    { title: 'Gửi / nhận', width: 230, render: shipLine },
    { title: 'Trạng thái', width: 200, render: (o) => <><StatusChip status={o.status} />{holdTag(o)}</> },
    { title: 'Tổng tiền', align: 'right', width: 120, render: (o) => <b>{vnd(o.totalPrice)}</b> },
    { title: 'Việc tiếp', width: 170, align: 'center', render: (o) => actionButton(o) }
  ];

  return (
    <div className="page">
      <PageHeader title="Đơn hàng" onRefresh={load}>
        <SearchBox value={keyword} onChange={setKeyword} placeholder="Mã đơn, tên hoặc SĐT khách" />
        <DatePicker.RangePicker value={receivedRange} onChange={setReceivedRange} format="DD/MM/YYYY" placeholder={['Nhận từ ngày', 'Nhận đến ngày']} />
        <Segmented value={view} onChange={v => setParam('view', v)} aria-label="Kiểu xem" options={[
          { value: 'list', label: 'Danh sách' },
          { value: 'cards', label: 'Thẻ' },
          { value: 'board', label: 'Bảng điều phối' }
        ]} />
      </PageHeader>
      <ErrorBox text={error} />

      {/* Nhóm + tích lọc trạng thái + sắp xếp, dùng chung cho Danh sách và Thẻ */}
      {view !== 'board' && (
        <Flex wrap gap={12} justify="space-between" align="center">
          <Tabs items={tabs} value={tab} onChange={changeTab} />
          <Flex wrap gap={12} align="center">
            {group.statuses?.length > 1 && (
              <Checkbox.Group value={picked} onChange={setPicked} aria-label="Lọc theo trạng thái"
                options={group.statuses.map(s => ({ value: s, label: `${ORDER_STATUS[s].label} (${inTab.filter(o => o.status === s).length})` }))} />
            )}
            <Select value={sort} onChange={setSort} style={{ width: 170 }} aria-label="Sắp xếp theo ưu tiên"
            options={Object.entries(SORTS).map(([value, s]) => ({ value, label: s.label }))} />
          </Flex>
        </Flex>
      )}

      {/* Kiểu danh sách: bảng cuộn trong khung */}
      {view === 'list' && (
        <Card style={{ height: `calc(${FULL_H} - 56px)`, overflow: 'hidden' }} styles={{ body: { padding: 0 } }}>
          <Table rowKey="id" size="middle" loading={loading} columns={columns} dataSource={rows} pagination={false}
            scroll={{ x: 1290, y: 'calc(100dvh - 300px)' }} locale={{ emptyText }}
            onRow={(o) => ({ onClick: () => openDetail(o), style: { cursor: 'pointer' } })} />
        </Card>
      )}

      {/* Kiểu thẻ (trước là màn "Kiểm đồ hôm nay"): nút to, gọi khách 1 chạm, hợp với điện thoại */}
      {view === 'cards' && (loading ? <Loading /> : (
        <div className="kd-grid">
          {rows.length === 0 && <Card style={{ gridColumn: '1 / -1' }}><Empty text={emptyText} /></Card>}
          {rows.map(o => (
            <Card key={o.id} hoverable size="small" onClick={() => openDetail(o)}
              title={<span className="code">{orderCode(o.id)}</span>} extra={<StatusChip status={o.status} />}>
              <div>
                <Typography.Text strong style={{ fontSize: 16 }}>{o.customerName || o.receiverName}</Typography.Text>
                <Typography.Paragraph type="secondary" style={{ margin: 0 }}>{itemsText(o)}</Typography.Paragraph>
                {holdTag(o)}
              </div>
              <Flex gap={8} align="flex-start">
                <Icon name={o.receiverStreet ? 'map' : 'store'} size={15} />
                <Typography.Text type="secondary" style={{ fontSize: 13 }}>{shipText(o)}{o.receiverStreet && ` · ${o.receiverStreet}`}</Typography.Text>
              </Flex>
              <Flex gap={8} align="center" className="kd-actions">
                <Button size="large" href={`tel:${o.customerPhone || o.receiverPhone}`} onClick={e => e.stopPropagation()} aria-label="Gọi khách" icon={<Icon name="phone" size={18} />} />
                {actionButton(o, 'large')}
              </Flex>
            </Card>
          ))}
        </div>
      ))}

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
