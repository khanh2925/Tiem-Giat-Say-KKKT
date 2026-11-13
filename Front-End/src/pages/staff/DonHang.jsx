import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { api } from '../../services/api';
import { ORDER_STATUS, ORDER_STATUS_KEYS } from '../../constants/status';
import { vnd, orderCode, dateTime } from '../../utils/format';
import './DonHang.css';

// Nút thao tác nhanh theo trạng thái: có "to" thì đổi trạng thái ngay, không thì mở chi tiết đơn
const NEXT_ACTION = {
  PENDING: { label: 'Kiểm đồ' },
  PENDING_PAYMENT: { label: 'Thu tiền' },
  PROCESSING: { label: 'Báo giặt xong', to: 'READY_FOR_PICKUP' },
  READY_FOR_PICKUP: { label: 'Trả đồ, thu tiền' },
  DELIVERING: { label: 'Đã giao xong', to: 'SHIPPED' },
  SHIPPED: { label: 'Hoàn tất', to: 'COMPLETED' },
  FAILED: { label: 'Xử lý' }
};
// Các cột của bảng điều phối (đơn còn đang chạy)
const BOARD_COLUMNS = ['PENDING', 'PENDING_PAYMENT', 'PROCESSING', 'READY_FOR_PICKUP', 'DELIVERING', 'FAILED'];

// Bỏ dấu, viết thường để tìm "bich" ra "Bích"
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[\s-]/g, '');
const itemsText = (o) => (o.items || []).map(i => `${i.serviceName} ×${i.quantity}`).join(', ');

export default function DonHang() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [keyword, setKeyword] = useState('');
  const [tab, setTab] = useState('ALL');
  const [view, setView] = useState('list'); // 'list' | 'board'
  const [toast, setToast] = useState(null);

  // Tải danh sách đơn, mới nhất lên đầu
  useEffect(() => {
    api.get('/api/orders')
      .then(list => setOrders(list.sort((a, b) => b.id - a.id)))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const showToast = (text, bad = false) => {
    setToast({ text, bad });
    setTimeout(() => setToast(null), 3000);
  };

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
  const rows = found.filter(o => tab === 'ALL' || o.status === tab);
  const countOf = (status) => found.filter(o => o.status === status).length;
  const openDetail = (o) => navigate(`/quan-ly/don-hang/${o.id}`);

  const pickupTag = (o) => (
    <span className="ship-tag"><Icon name={o.isPickup ? 'truck' : 'store'} size={13} />{o.isPickup ? 'Giao tận nơi' : 'Gửi tại quầy'}</span>
  );

  return (
    <>
      <header className="dh-top">
        <label className="dh-search">
          <Icon name="search" />
          <span className="sr">Tìm đơn</span>
          <input className="in" type="search" value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="Mã đơn, tên hoặc SĐT khách" />
        </label>
        <span className="spacer" />
        <Link to="/quan-ly/tao-don" className="btn btn-primary btn-sm"><Icon name="plus" size={16} />Tạo đơn</Link>
      </header>

      <div className="page">
        <h1 className="sr">Đơn hàng</h1>
        <section className="card">
          <div className="dh-tabs">
            {view === 'list' && [{ key: 'ALL', label: 'Tất cả', n: found.length }]
              .concat(ORDER_STATUS_KEYS.map(k => ({ key: k, label: ORDER_STATUS[k].label, n: countOf(k), cls: ORDER_STATUS[k].cls })))
              .map(t => (
                <button key={t.key} type="button" className={'dh-tab' + (tab === t.key ? ' on' : '')} onClick={() => setTab(t.key)}>
                  {t.cls && <span className={'dot ' + t.cls} />}{t.label}<span className="n">{t.n}</span>
                </button>
              ))}
            <div className="seg" style={{ margin: '8px 0 8px auto' }}>
              <button type="button" className={view === 'list' ? 'on' : ''} onClick={() => setView('list')}><Icon name="orders" size={15} />Danh sách</button>
              <button type="button" className={view === 'board' ? 'on' : ''} onClick={() => setView('board')}><Icon name="chart" size={15} />Bảng điều phối</button>
            </div>
          </div>

          {loading && <p className="empty">Đang tải đơn hàng…</p>}
          {error && <p className="empty err">{error}</p>}

          {/* Kiểu danh sách */}
          {!loading && !error && view === 'list' && (rows.length === 0 ? (
            <div className="empty">
              <h3>{keyword ? `Không có kết quả cho “${keyword}”` : 'Trống'}</h3>
              {keyword && <button type="button" className="btn btn-sm" style={{ marginTop: 8 }} onClick={() => setKeyword('')}>Xóa tìm kiếm</button>}
            </div>
          ) : (
            <div className="tbl-wrap">
              <table className="tbl">
                <thead><tr>
                  <th>Mã đơn</th><th>Khách hàng</th><th>Đồ gửi</th><th>Ngày nhận</th>
                  <th>Trạng thái</th><th className="num">Tổng tiền</th><th className="num">Thao tác</th>
                </tr></thead>
                <tbody>
                  {rows.map(o => {
                    const action = NEXT_ACTION[o.status];
                    return (
                      <tr key={o.id} className="dh-row" onClick={() => openDetail(o)}>
                        <td><span className="code">{orderCode(o.id)}</span><br />{pickupTag(o)}</td>
                        <td><span className="b">{o.customerName}</span><br /><span className="xs muted">{o.customerPhone}</span></td>
                        <td className="ink2" style={{ maxWidth: 280 }}>{itemsText(o)}</td>
                        <td className="small" style={{ whiteSpace: 'nowrap' }}>{dateTime(o.receivedDate) || <span className="muted">Chưa nhận</span>}</td>
                        <td><StatusChip status={o.status} /></td>
                        <td className="num b" style={{ whiteSpace: 'nowrap' }}>{vnd(o.totalPrice)}</td>
                        <td className="num" style={{ whiteSpace: 'nowrap' }} onClick={e => e.stopPropagation()}>
                          {action && (
                            <button type="button" className="btn btn-sm" onClick={() => (action.to ? changeStatus(o, action.to) : openDetail(o))}>{action.label}</button>
                          )}
                          <select className="in" aria-label={`Đổi trạng thái ${orderCode(o.id)}`} value={o.status}
                            style={{ display: 'inline-block', width: 'auto', height: 34, marginLeft: 6, fontSize: 13 }}
                            onChange={e => changeStatus(o, e.target.value)}>
                            {ORDER_STATUS_KEYS.map(k => <option key={k} value={k}>{ORDER_STATUS[k].label}</option>)}
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="row small muted" style={{ justifyContent: 'space-between', padding: '12px 16px' }}>
                <span>{rows.length} / {found.length} đơn</span>
                <span>Tổng giá trị: <strong style={{ color: 'var(--ink)' }}>{vnd(rows.reduce((sum, o) => sum + o.totalPrice, 0))}</strong></span>
              </div>
            </div>
          ))}

          {/* Kiểu bảng điều phối: mỗi trạng thái 1 cột */}
          {!loading && !error && view === 'board' && (
            <div className="board">
              {BOARD_COLUMNS.map(status => {
                const cards = found.filter(o => o.status === status);
                return (
                  <section key={status} className="board-col">
                    <header className="row" style={{ padding: '2px 4px 10px' }}>
                      <span className={'dot ' + ORDER_STATUS[status].cls} />
                      <h3 style={{ fontSize: 13 }}>{ORDER_STATUS[status].label}</h3>
                      <span className="small muted b" style={{ marginLeft: 'auto' }}>{cards.length}</span>
                    </header>
                    {cards.length === 0 && <p className="small muted" style={{ textAlign: 'center', padding: 12 }}>Trống</p>}
                    <div className="col">
                      {cards.map(o => (
                        <Link key={o.id} to={`/quan-ly/don-hang/${o.id}`} className="kcard">
                          <div className="row" style={{ justifyContent: 'space-between' }}><strong>{orderCode(o.id)}</strong>{pickupTag(o)}</div>
                          <div><span className="b">{o.customerName}</span><br /><span className="xs muted">{itemsText(o)}</span></div>
                          <div className="row" style={{ justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid var(--rule)' }}>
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
      </div>

      {toast && <div role="status" className={'toast' + (toast.bad ? ' bad' : '')}>{toast.text}</div>}
    </>
  );
}
