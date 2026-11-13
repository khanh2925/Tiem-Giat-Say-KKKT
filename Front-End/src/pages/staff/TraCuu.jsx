import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { ORDER_STATUS, ORDER_STATUS_KEYS } from '../../constants/status';
import { vnd, orderCode, dateTime, initials } from '../../utils/format';

const SAMPLES = ['bình', '0901', 'vest', 'DH-0004'];
const UNIT = { KG: 'kg', ITEM: 'món' };
// Bỏ dấu, viết thường, bỏ khoảng trắng/gạch để "dh0004" khớp "DH-0004", "binh" khớp "Bình"
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[\s-]/g, '');

// Tra cứu chung: đơn, khách, dịch vụ (backend chưa có API tìm chung nên tải về rồi lọc ở trình duyệt)
export default function TraCuu() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null); // { orders, customers, services }
  const [error, setError] = useState('');
  const [keyword, setKeyword] = useState('');
  const [tab, setTab] = useState('orders');
  const [status, setStatus] = useState('ALL');

  useEffect(() => {
    Promise.all([api.get('/api/orders'), api.get('/api/customers'), api.get('/api/services')])
      .then(([orders, customers, services]) => setData({ orders: orders.sort((a, b) => b.id - a.id), customers, services }))
      .catch(e => setError(e.message));
  }, []);

  const q = norm(keyword);
  const hit = (text) => !q || norm(text).includes(q);

  const orders = data ? data.orders.filter(o =>
    hit(orderCode(o.id) + o.customerName + o.customerPhone + o.items.map(i => i.serviceName).join(' ')) &&
    (status === 'ALL' || o.status === status)) : [];
  const customers = data ? data.customers.filter(c => hit(c.name + c.phoneNumber + c.email)) : [];
  const services = data ? data.services.filter(s => hit(s.name + s.categoryName)) : [];
  const counts = { orders: orders.length, customers: customers.length, services: services.length };

  // Bấm 1 khách: chuyển sang tab đơn, lọc theo SĐT của khách đó
  const showOrdersOf = (c) => { setKeyword(c.phoneNumber); setStatus('ALL'); setTab('orders'); };

  return (
    <>
      <header style={{ height: 60, background: 'var(--surface)', borderBottom: '1px solid var(--rule)', padding: '0 24px', display: 'flex', alignItems: 'center' }}>
        <h1 style={{ fontSize: 20 }}>Tra cứu</h1>
      </header>

      <div className="page">
        <label className="row in" style={{ maxWidth: 720, height: 52, borderRadius: 16, gap: 10, padding: '0 14px' }}>
          <Icon name="search" style={{ color: 'var(--muted)' }} />
          <span className="sr">Từ khoá</span>
          <input type="search" value={keyword} onChange={e => setKeyword(e.target.value)} autoFocus
            placeholder="Tên khách, SĐT, mã đơn (DH-0004) hoặc tên dịch vụ"
            style={{ flex: 1, minWidth: 0, border: 0, outline: 'none', background: 'transparent', fontSize: 16 }} />
        </label>
        <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
          <span className="small muted">Thử nhanh:</span>
          {SAMPLES.map(s => <button key={s} type="button" className="btn btn-sm" onClick={() => setKeyword(s)}>{s}</button>)}
        </div>

        <section className="card">
          <div className="row" style={{ flexWrap: 'wrap', justifyContent: 'space-between', padding: '10px 12px', borderBottom: '1px solid var(--rule)' }}>
            <div className="tabs" role="tablist">
              {[['orders', 'Đơn hàng'], ['customers', 'Khách hàng'], ['services', 'Dịch vụ']].map(([key, label]) => (
                <button key={key} type="button" role="tab" aria-selected={tab === key} className={'tab' + (tab === key ? ' on' : '')} onClick={() => setTab(key)}>
                  {label} <span className="muted">{counts[key]}</span>
                </button>
              ))}
            </div>
            {tab === 'orders' && (
              <label className="row small ink2">Trạng thái
                <select className="in" style={{ width: 'auto', height: 36 }} value={status} onChange={e => setStatus(e.target.value)}>
                  <option value="ALL">Tất cả</option>
                  {ORDER_STATUS_KEYS.map(k => <option key={k} value={k}>{ORDER_STATUS[k].label}</option>)}
                </select>
              </label>
            )}
          </div>

          {error && <p className="empty err">{error}</p>}
          {!data && !error && <p className="empty">Đang tải dữ liệu…</p>}

          {data && counts[tab] === 0 && (
            <div className="empty">
              <p>Không có kết quả{keyword && ` cho “${keyword}”`}.</p>
              <p className="xs">Thử gõ ngắn hơn, tìm theo SĐT (0901…) hoặc mã đơn (DH-0004).</p>
              {keyword && <button type="button" className="btn btn-sm" style={{ marginTop: 8 }} onClick={() => setKeyword('')}>Xóa tìm kiếm</button>}
            </div>
          )}

          {data && tab === 'orders' && orders.length > 0 && (
            <div className="tbl-wrap">
              <table className="tbl">
                <thead><tr><th>Mã đơn</th><th>Khách</th><th>Đồ</th><th>Ngày nhận</th><th className="num">Tổng</th><th>Trạng thái</th><th /></tr></thead>
                <tbody>
                  {orders.map(o => (
                    <tr key={o.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/quan-ly/don-hang/${o.id}`)}>
                      <td className="mono">{orderCode(o.id)}</td>
                      <td><span className="b">{o.customerName}</span><br /><span className="xs muted">{o.customerPhone}</span></td>
                      <td className="ink2">{o.items.map(i => i.serviceName).join(', ')}</td>
                      <td className="ink2" style={{ whiteSpace: 'nowrap' }}>{dateTime(o.receivedDate) || '—'}</td>
                      <td className="num b">{vnd(o.totalPrice)}</td>
                      <td><StatusChip status={o.status} /></td>
                      <td className="num"><Link to={`/quan-ly/don-hang/${o.id}`} className="btn btn-sm">Mở đơn</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {data && tab === 'customers' && customers.length > 0 && (
            <div className="tbl-wrap">
              <table className="tbl">
                <thead><tr><th>Khách hàng</th><th>SĐT</th><th>Email</th><th className="num">Số đơn</th><th>Đơn gần nhất</th><th /></tr></thead>
                <tbody>
                  {customers.map(c => {
                    const mine = data.orders.filter(o => o.customerId === c.id);
                    return (
                      <tr key={c.id}>
                        <td><span className="row"><span className="avatar">{initials(c.name)}</span><span className="b">{c.name}</span></span></td>
                        <td>{c.phoneNumber}</td>
                        <td className="ink2">{c.email}</td>
                        <td className="num">{mine.length}</td>
                        <td className="mono">{mine.length ? orderCode(mine[0].id) : '—'}</td>
                        <td className="num"><button type="button" className="btn btn-sm" onClick={() => showOrdersOf(c)}>Xem đơn của khách</button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {data && tab === 'services' && services.length > 0 && (
            <div className="tbl-wrap">
              <table className="tbl">
                <thead><tr><th>Dịch vụ</th><th>Loại</th><th className="num">Giá</th><th /></tr></thead>
                <tbody>
                  {services.map(s => (
                    <tr key={s.id}>
                      <td><span className="row" style={{ gap: 10 }}>
                        <img src={s.imageUrl} alt="" style={{ width: 40, height: 40, borderRadius: 12, objectFit: 'cover' }} /><span className="b">{s.name}</span>
                      </span></td>
                      <td className="ink2">{s.categoryName}</td>
                      <td className="num">{vnd(s.price)} / {UNIT[s.unit]}</td>
                      <td className="num">
                        {/* Trang quản lý dịch vụ chỉ dành cho quản lý; nhân viên thì mở trang tạo đơn */}
                        <Link to={user?.roleName === 'ADMIN' ? '/quan-ly/dich-vu' : '/quan-ly/tao-don'} className="btn btn-sm">
                          {user?.roleName === 'ADMIN' ? 'Xem dịch vụ' : 'Tạo đơn'}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
