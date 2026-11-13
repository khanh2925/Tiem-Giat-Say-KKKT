import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import StatusChip from '../../components/common/StatusChip';
import { PageHeader, Tabs, SearchBox, Loading, Empty, ErrorBox } from '../../components/common/ui';
import { api } from '../../services/api';
import { useAuth, useBase } from '../../context/AuthContext';
import { ORDER_STATUS, ORDER_STATUS_KEYS } from '../../constants/status';
import { vnd, orderCode, dateTime, initials } from '../../utils/format';
import './TraCuu.css';

const SAMPLES = ['bình', '0901', 'vest', 'DH-0004'];
const UNIT = { KG: 'kg', ITEM: 'món' };
// Bỏ dấu, viết thường, bỏ khoảng trắng/gạch để "dh0004" khớp "DH-0004", "binh" khớp "Bình"
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[\s-]/g, '');

// Tra cứu chung: đơn, khách, dịch vụ (backend chưa có API tìm chung nên tải về rồi lọc ở trình duyệt)
export default function TraCuu() {
  const base = useBase();   // '/admin' hoặc '/employee'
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

  const tabs = [['orders', 'Đơn hàng'], ['customers', 'Khách hàng'], ['services', 'Dịch vụ']]
    .map(([key, label]) => ({ key, label, count: counts[key] }));

  return (
    <div className="page">
      <PageHeader title="Tra cứu" sub="Tìm đơn, khách hoặc dịch vụ theo tên, SĐT, mã đơn." />

      <div className="toolbar">
        <SearchBox value={keyword} onChange={setKeyword} placeholder="Tên khách, SĐT, mã đơn (DH-0004) hoặc tên dịch vụ" style={{ width: 'min(560px, 100%)' }} />
        <span className="small muted">Thử nhanh:</span>
        {SAMPLES.map(s => <button key={s} type="button" className="btn btn-sm" onClick={() => setKeyword(s)}>{s}</button>)}
        {keyword && <button type="button" className="btn btn-sm btn-quiet" onClick={() => setKeyword('')}>Xóa tìm kiếm</button>}
      </div>

      <div className="toolbar">
        <Tabs items={tabs} value={tab} onChange={setTab} />
        <span className="spacer" />
        {tab === 'orders' && (
          <label className="row small ink2">Trạng thái
            <select className="in tc-select" value={status} onChange={e => setStatus(e.target.value)}>
              <option value="ALL">Tất cả</option>
              {ORDER_STATUS_KEYS.map(k => <option key={k} value={k}>{ORDER_STATUS[k].label}</option>)}
            </select>
          </label>
        )}
      </div>

      <section className="card">
        <ErrorBox text={error} />
        {!data && !error && <Loading />}
        {data && counts[tab] === 0 && (
          <Empty text={`Không có kết quả${keyword ? ` cho “${keyword}”` : ''}. Thử gõ ngắn hơn, tìm theo SĐT (0901…) hoặc mã đơn (DH-0004).`} />
        )}

        {data && tab === 'orders' && orders.length > 0 && (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Mã đơn</th><th>Khách</th><th>Đồ</th><th>Ngày nhận</th><th className="num">Tổng</th><th>Trạng thái</th><th /></tr></thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o.id} className="tc-row" onClick={() => navigate(`${base}/don-hang/${o.id}`)}>
                    <td className="mono">{orderCode(o.id)}</td>
                    <td><span className="b">{o.customerName}</span><br /><span className="xs muted">{o.customerPhone}</span></td>
                    <td className="ink2">{o.items.map(i => i.serviceName).join(', ')}</td>
                    <td className="ink2 tc-nowrap">{dateTime(o.receivedDate) || '—'}</td>
                    <td className="num b">{vnd(o.totalPrice)}</td>
                    <td><StatusChip status={o.status} /></td>
                    <td className="num"><Link to={`${base}/don-hang/${o.id}`} className="btn btn-sm">Mở đơn</Link></td>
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
                    <td><span className="row"><img src={s.imageUrl} alt="" className="tc-img" /><span className="b">{s.name}</span></span></td>
                    <td className="ink2">{s.categoryName}</td>
                    <td className="num">{vnd(s.price)} / {UNIT[s.unit]}</td>
                    <td className="num">
                      {/* Trang quản lý dịch vụ chỉ dành cho quản lý; nhân viên thì mở trang tạo đơn */}
                      <Link to={user?.roleName === 'ADMIN' ? base + '/dich-vu' : base + '/tao-don'} className="btn btn-sm">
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
  );
}
