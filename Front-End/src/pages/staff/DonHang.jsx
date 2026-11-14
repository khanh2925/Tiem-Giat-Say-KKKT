import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { PageHeader, Tabs, SearchBox, Loading, Empty, ErrorBox, useToast } from '../../components/common/ui';
import { api } from '../../services/api';
import { ORDER_STATUS, ORDER_STATUS_KEYS } from '../../constants/status';
import { vnd, orderCode, dateTime, shipText } from '../../utils/format';
import './DonHang.css';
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

export default function DonHang() {
  const base = useBase();   // '/admin' hoặc '/employee'
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [keyword, setKeyword] = useState('');
  const [tab, setTab] = useState('ALL');
  const [view, setView] = useState('list'); // 'list' | 'board'
  const [toast, showToast] = useToast();

  // Tải danh sách đơn, mới nhất lên đầu
  useEffect(() => {
    api.get('/api/orders')
      .then(list => setOrders(list.sort((a, b) => b.id - a.id)))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  // Đổi trạng thái 1 đơn rồi thay dòng đó trong danh sách
  const changeStatus = async (order, status) => {
    try {
      const updated = await api.put(`/api/orders/${order.id}/status?status=${status}`);
      setOrders(orders.map(o => (o.id === order.id ? updated : o)));
      showToast(`${orderCode(order.id)} → ${ORDER_STATUS[status].label}`);
    } catch (e) {
      showToast(e.message, true);
    }
  };

  // Lọc theo ô tìm (mã / tên / SĐT), rồi theo tab trạng thái
  const q = norm(keyword);
  const found = orders.filter(o => !q || norm(orderCode(o.id) + o.id + o.customerName + o.customerPhone).includes(q));
  const boardCols = BOARD_COLUMNS.filter(st => !SIDE_COLUMNS.includes(st) || found.some(o => o.status === st));
  const rows = found.filter(o => tab === 'ALL' || o.status === tab);
  const tabs = [{ key: 'ALL', label: 'Tất cả', count: found.length }]
    .concat(ORDER_STATUS_KEYS.map(k => ({ key: k, label: ORDER_STATUS[k].label, count: found.filter(o => o.status === k).length })));
  const openDetail = (o) => navigate(`${base}/don-hang/${o.id}`);

  const pickupTag = (o) => (
    <span className="dh-ship"><Icon name={o.isPickup || o.isDelivery ? 'truck' : 'store'} size={13} />{shipText(o)}</span>
  );

  return (
    <div className="page">
      <PageHeader title="Đơn hàng">
        <Link to={base + '/tao-don'} className="btn btn-primary">
          <Icon name="plus" size={16} stroke={2.4} />Tạo đơn
        </Link>
      </PageHeader>

      <div className="toolbar">
        <SearchBox value={keyword} onChange={setKeyword} placeholder="Mã đơn, tên hoặc SĐT khách" />
        {keyword && <button type="button" className="btn btn-sm btn-quiet" onClick={() => setKeyword('')}>Xóa tìm kiếm</button>}
        <span className="spacer" />
        <div className="dh-seg">
          <button type="button" className={view === 'list' ? 'on' : ''} onClick={() => setView('list')}><Icon name="orders" size={15} />Danh sách</button>
          <button type="button" className={view === 'board' ? 'on' : ''} onClick={() => setView('board')}><Icon name="chart" size={15} />Bảng điều phối</button>
        </div>
      </div>

      {view === 'list' && <Tabs items={tabs} value={tab} onChange={setTab} />}

      <section className="card">
        {loading && <Loading />}
        <ErrorBox text={error} />

        {/* Kiểu danh sách */}
        {!loading && !error && view === 'list' && (rows.length === 0 ? (
          <Empty text={keyword ? `Không có kết quả cho “${keyword}”.` : 'Chưa có đơn nào.'} />
        ) : (
          <div className="tbl-wrap">
            <table className="tbl dh-table">
              <thead><tr>
                <th>Mã đơn</th><th>Khách hàng</th><th>Đồ gửi</th><th>Trạng thái</th><th className="num">Tổng tiền</th><th className="num">Thao tác</th>
              </tr></thead>
              <tbody>
                {rows.map(o => {
                  // Đơn giặt xong mà hẹn giao tận nhà: chờ shipper, không phải trả tại quầy
                  const action = o.status === 'READY_FOR_PICKUP' && o.isDelivery && o.receiverStreet ? { label: 'Chờ shipper giao' } : NEXT_ACTION[o.status];
                  return (
                    <tr key={o.id} className="dh-row" onClick={() => openDetail(o)}>
                      <td><span className="dh-code">{orderCode(o.id)}</span><br />{pickupTag(o)}</td>
                      <td><span className="b">{o.customerName}</span><br /><span className="xs muted">{o.customerPhone}</span></td>
                      <td className="ink2 dh-items">{itemsText(o)}</td>
                      <td className="dh-nowrap"><StatusChip status={o.status} /><br /><span className="xs muted">{o.receivedDate ? 'Nhận ' + dateTime(o.receivedDate) : 'Chưa nhận đồ'}</span></td>
                      <td className="num b dh-nowrap">{vnd(o.totalPrice)}</td>
                      <td className="num" onClick={e => e.stopPropagation()}>
                        <div className="dh-acts">
                        {action && (
                          <button type="button" className="btn btn-sm" onClick={() => (action.to ? changeStatus(o, action.to) : openDetail(o))}>{action.label}</button>
                        )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="dh-foot small muted">
              <span>{rows.length} / {found.length} đơn</span>
              <span>Tổng giá trị: <strong className="dh-sum">{vnd(rows.reduce((sum, o) => sum + o.totalPrice, 0))}</strong></span>
            </div>
          </div>
        ))}

        {/* Kiểu bảng điều phối: mỗi trạng thái 1 cột */}
        {!loading && !error && view === 'board' && (
          <div className="dh-board" style={{ gridTemplateColumns: `repeat(${boardCols.length}, minmax(180px, 1fr))` }}>
            {boardCols.map(status => {
              const cards = found.filter(o => o.status === status);
              return (
                <section key={status} className="dh-col">
                  <header className="row dh-col-head">
                    <span className={'dh-dot ' + ORDER_STATUS[status].cls} />
                    <h3 className="small">{ORDER_STATUS[status].label}</h3>
                    <span className="spacer" />
                    <span className="small muted b">{cards.length}</span>
                  </header>
                  {cards.length === 0 && <p className="small muted dh-none">Trống</p>}
                  <div className="col">
                    {cards.map(o => (
                      <Link key={o.id} to={`${base}/don-hang/${o.id}`} className="dh-card">
                        <div className="dh-between"><strong>{orderCode(o.id)}</strong>{pickupTag(o)}</div>
                        <div><span className="b">{o.customerName}</span><br /><span className="xs muted">{itemsText(o)}</span></div>
                        <div className="dh-between dh-card-foot">
                          <span className="xs muted">{dateTime(o.receivedDate)}</span><strong>{vnd(o.totalPrice)}</strong>
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </section>

      {toast}
    </div>
  );
}
