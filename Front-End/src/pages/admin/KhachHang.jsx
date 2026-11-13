import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { vnd, orderCode, date, initials } from '../../utils/format';

const EMPTY_FORM = { name: '', phoneNumber: '', email: '', dateOfBirth: '', password: '' };
const TABS = [['ALL', 'Tất cả'], ['ACTIVE', 'Đang hoạt động'], ['LOCKED', 'Đã khoá']];

// Màn quản lý khách hàng: danh sách, xem chi tiết, thêm/sửa, khoá
export default function KhachHang() {
  const [customers, setCustomers] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [tab, setTab] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState(null);   // khách đang mở chi tiết
  const [detail, setDetail] = useState(null);   // { orders, addresses } của khách đang mở
  const [form, setForm] = useState(null);       // null = đóng form; có id = đang sửa
  const [formErr, setFormErr] = useState('');
  const [toast, setToast] = useState('');

  // Tìm theo tên/SĐT/email: đợi gõ xong 300ms rồi mới gọi API
  useEffect(() => {
    const timer = setTimeout(load, 300);
    return () => clearTimeout(timer);
  }, [keyword]);

  function load() {
    setLoading(true);
    api.get('/api/customers' + (keyword ? '?keyword=' + encodeURIComponent(keyword) : ''))
      .then(data => { setCustomers(data); setError(''); })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  }

  // Mở/đóng chi tiết: lấy đơn và địa chỉ của khách
  function toggleDetail(c) {
    if (openId === c.id) return setOpenId(null);
    setOpenId(c.id);
    setDetail(null);
    Promise.all([api.get(`/api/orders/customer/${c.id}`), api.get(`/api/customers/${c.id}/addresses`)])
      .then(([orders, addresses]) => setDetail({ orders, addresses }))
      .catch(e => setDetail({ error: e.message }));
  }

  function openForm(c) {
    setFormErr('');
    setForm(c ? { id: c.id, name: c.name || '', phoneNumber: c.phoneNumber || '', email: c.email || '', dateOfBirth: c.dateOfBirth || '', password: '' } : EMPTY_FORM);
  }

  // Lưu form: có id thì sửa (PUT), không thì thêm mới (POST)
  async function save(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.phoneNumber.trim()) return setFormErr('Vui lòng nhập họ tên và số điện thoại');
    const body = { name: form.name, phoneNumber: form.phoneNumber, email: form.email, password: form.password, dateOfBirth: form.dateOfBirth || null };
    try {
      if (form.id) await api.put('/api/customers/' + form.id, body);
      else await api.post('/api/customers', body);
      showToast(form.id ? 'Đã lưu thông tin khách' : 'Đã thêm khách mới');
      setForm(null);
      load();
    } catch (err) { setFormErr(err.message); }
  }

  // Khoá / mở khoá tài khoản khách
  async function toggleLock(c) {
    if (!window.confirm(c.active ? `Khoá tài khoản của ${c.name}?` : `Mở khoá tài khoản của ${c.name}?`)) return;
    try {
      await api.put('/api/customers/' + c.id, { active: !c.active });
      showToast(c.active ? 'Đã khoá tài khoản' : 'Đã mở khoá tài khoản');
      load();
    } catch (err) { showToast(err.message); }
  }

  const activeCount = customers.filter(c => c.active).length;
  const shown = customers.filter(c => tab === 'ALL' || (tab === 'ACTIVE') === !!c.active);
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <div className="page">
      <div className="page-head">
        <h1>Khách hàng</h1>
        <span className="spacer" />
        <label className="row" style={{ position: 'relative', width: 300, maxWidth: '100%' }}>
          <span className="sr">Tìm kiếm</span>
          <Icon name="search" size={16} style={{ position: 'absolute', left: 12, color: 'var(--muted)' }} />
          <input className="in" type="search" style={{ paddingLeft: 36 }} placeholder="Tên, SĐT hoặc email"
            value={keyword} onChange={e => setKeyword(e.target.value)} />
        </label>
        <button className="btn btn-primary" onClick={() => openForm(null)}><Icon name="plus" size={16} />Thêm khách</button>
      </div>

      {/* Ô thống kê */}
      <div className="row" style={{ flexWrap: 'wrap', gap: 14 }}>
        <div className="stat"><span className="small b">Tổng khách</span><span className="fig">{customers.length}</span></div>
        <div className="stat"><span className="small b">Đang hoạt động</span><span className="fig">{activeCount}</span></div>
        <div className="stat"><span className="small b">Đã khoá</span><span className="fig" style={{ color: 'var(--bad-ink)' }}>{customers.length - activeCount}</span></div>
      </div>

      {/* Form thêm / sửa khách */}
      {form && (
        <form className="card card-pad col" style={{ borderColor: 'var(--accent)', gap: 12 }} onSubmit={save}>
          <h3>{form.id ? 'Sửa thông tin khách' : 'Thêm khách mới'}</h3>
          <div className="grid-form">
            <label><span className="lbl">Họ tên *</span><input className="in" value={form.name} onChange={set('name')} /></label>
            <label><span className="lbl">Số điện thoại *</span><input className="in" type="tel" value={form.phoneNumber} onChange={set('phoneNumber')} /></label>
            <label><span className="lbl">Email {!form.id && '*'}</span><input className="in" type="email" placeholder="ten@email.com" value={form.email} onChange={set('email')} /></label>
            <label><span className="lbl">Ngày sinh</span><input className="in" type="date" value={form.dateOfBirth} onChange={set('dateOfBirth')} /></label>
            <label><span className="lbl">{form.id ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu *'}</span>
              <input className="in" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} /></label>
          </div>
          {formErr && <p className="err" role="alert">{formErr}</p>}
          <div className="row">
            <button className="btn btn-primary">Lưu</button>
            <button type="button" className="btn" onClick={() => setForm(null)}>Huỷ</button>
          </div>
        </form>
      )}

      <div className="tabs">
        {TABS.map(([key, label]) => (
          <button key={key} className={'tab' + (tab === key ? ' on' : '')} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>

      {/* Bảng khách, bấm 1 dòng để mở chi tiết ngay bên dưới */}
      <div className="card tbl-wrap">
        <table className="tbl" style={{ minWidth: 640 }}>
          <thead><tr><th style={{ width: 28 }} /><th>Khách hàng</th><th>Email</th><th>Ngày sinh</th><th>Trạng thái</th></tr></thead>
          <tbody>
            {shown.map(c => [
              <tr key={c.id} onClick={() => toggleDetail(c)} style={{ cursor: 'pointer' }}>
                <td className="muted"><Icon name="next" size={14} style={{ transform: openId === c.id ? 'rotate(90deg)' : 'none' }} /></td>
                <td>
                  <div className="row" style={{ gap: 10 }}>
                    <span className="avatar">{initials(c.name)}</span>
                    <div><div className="b">{c.name}</div><div className="xs muted">{c.phoneNumber}</div></div>
                  </div>
                </td>
                <td className="ink2">{c.email}</td>
                <td>{date(c.dateOfBirth)}</td>
                <td><span className={'chip ' + (c.active ? 'chip-ok' : 'chip-bad')}>{c.active ? 'Đang hoạt động' : 'Đã khoá'}</span></td>
              </tr>,
              openId === c.id && (
                <tr key={c.id + '-detail'}>
                  <td colSpan={5} style={{ background: 'var(--paper)', borderBottom: '2px solid var(--accent)' }}>
                    <CustomerDetail customer={c} detail={detail} onEdit={() => openForm(c)} onLock={() => toggleLock(c)} />
                  </td>
                </tr>
              )
            ])}
          </tbody>
        </table>
        {loading && <div className="empty">Đang tải…</div>}
        {!loading && error && <div className="empty err">{error}</div>}
        {!loading && !error && shown.length === 0 && <div className="empty">Không có khách nào khớp.</div>}
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

// Phần chi tiết 1 khách: nút thao tác, số đơn, đã chi, đơn gần đây, địa chỉ
function CustomerDetail({ customer, detail, onEdit, onLock }) {
  const orders = detail?.orders || [];
  const spent = orders.filter(o => o.status !== 'CANCELLED').reduce((sum, o) => sum + (o.totalPrice || 0), 0);
  const box = { padding: '12px 14px', borderRadius: 10, background: 'var(--surface)', border: '1px solid var(--rule)' };

  return (
    <div className="col" style={{ gap: 14, padding: '8px 4px' }}>
      <div className="row" style={{ flexWrap: 'wrap', gap: 12 }}>
        <span className="avatar" style={{ width: 48, height: 48, fontSize: 16, background: 'var(--grad-brand)', color: '#fff' }}>{initials(customer.name)}</span>
        <div style={{ flex: 1, minWidth: 200 }}>
          <h3>{customer.name}</h3>
          <div className="small muted row" style={{ flexWrap: 'wrap', columnGap: 16 }}>
            <span>{customer.phoneNumber}</span><span>{customer.email}</span>
          </div>
        </div>
        <Link to="/quan-ly/tao-don" className="btn btn-primary btn-sm">Tạo đơn cho khách</Link>
        <button className="btn btn-sm" onClick={onEdit}><Icon name="edit" size={14} />Sửa thông tin</button>
        <button className={'btn btn-sm' + (customer.active ? ' btn-danger' : '')} onClick={onLock}>
          {customer.active ? 'Khoá tài khoản' : 'Mở khoá'}
        </button>
      </div>

      {!detail && <p className="muted small">Đang tải…</p>}
      {detail?.error && <p className="err">{detail.error}</p>}
      {detail && !detail.error && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, alignItems: 'start' }}>
          <div style={box}><span className="xs muted">Số đơn</span><br /><strong style={{ fontSize: 24, fontWeight: 600 }}>{orders.length}</strong></div>
          <div style={box}><span className="xs muted">Đã chi</span><br /><strong style={{ fontSize: 24, fontWeight: 600 }}>{vnd(spent)}</strong></div>

          <div className="col" style={{ gap: 6, gridColumn: 'span 2' }}>
            <strong className="xs muted">Đơn gần đây</strong>
            {orders.length === 0 && <span className="small muted">Khách chưa có đơn nào.</span>}
            {[...orders].sort((a, b) => b.id - a.id).slice(0, 3).map(o => (
              <Link key={o.id} to={'/quan-ly/don-hang/' + o.id} className="row small"
                style={{ ...box, padding: '6px 10px', textDecoration: 'none', color: 'inherit' }}>
                <span className="mono xs muted" style={{ width: 64 }}>{orderCode(o.id)}</span>
                <span style={{ flex: 1 }} className="b">{o.items?.map(i => i.serviceName).join(', ')}</span>
                <StatusChip status={o.status} />
                <strong>{vnd(o.totalPrice)}</strong>
              </Link>
            ))}
          </div>

          <div className="col" style={{ gap: 6 }}>
            <strong className="xs muted">Địa chỉ</strong>
            {detail.addresses.length === 0 && <span className="small muted">Chưa có địa chỉ.</span>}
            {detail.addresses.map(a => (
              <div key={a.id} className="small" style={{ ...box, padding: '6px 10px' }}>
                {a.address}{a.deliveryAreaName && <span className="muted">, {a.deliveryAreaName}</span>}
                {a.isDefault && <span className="chip chip-blue" style={{ marginLeft: 6 }}>Mặc định</span>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
