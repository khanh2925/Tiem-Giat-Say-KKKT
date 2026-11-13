import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { PageHeader, Tabs, SearchBox, Modal, Loading, Empty, ErrorBox, useToast } from '../../components/common/ui';
import { vnd, orderCode, date, initials } from '../../utils/format';
import './KhachHang.css';
import { useBase } from '../../context/AuthContext';

const EMPTY_FORM = { name: '', phoneNumber: '', email: '', dateOfBirth: '', password: '' };

// Màn quản lý khách hàng: danh sách, xem chi tiết, thêm/sửa, khóa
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
  const [toast, showToast] = useToast();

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
      showToast(form.id ? 'Đã lưu thông tin khách' : 'Đã thêm khách');
      setForm(null);
      load();
    } catch (err) { setFormErr(err.message); }
  }

  // Khóa / mở khóa tài khoản khách
  async function toggleLock(c) {
    if (!window.confirm(c.active ? `Khóa tài khoản của ${c.name}?` : `Mở khóa tài khoản của ${c.name}?`)) return;
    try {
      await api.put('/api/customers/' + c.id, { active: !c.active });
      showToast(c.active ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản');
      load();
    } catch (err) { showToast(err.message, true); }
  }

  const activeCount = customers.filter(c => c.active).length;
  const lockedCount = customers.length - activeCount;
  const shown = customers.filter(c => tab === 'ALL' || (tab === 'ACTIVE') === !!c.active);
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <div className="page">
      <PageHeader title="Khách hàng" sub="Tìm khách, xem đơn gần đây và địa chỉ, khóa tài khoản">
        <button className="btn btn-primary" onClick={() => openForm(null)}><Icon name="plus" size={16} />Thêm khách</button>
      </PageHeader>

      {/* Ô thống kê */}
      <div className="qkh-stats">
        <div className="stat"><span className="small b">Tổng khách</span><span className="fig">{customers.length}</span></div>
        <div className="stat"><span className="small b">Đang hoạt động</span><span className="fig">{activeCount}</span></div>
        <div className="stat"><span className="small b">Đã khóa</span><span className="fig">{lockedCount}</span></div>
      </div>

      <div className="toolbar">
        <Tabs value={tab} onChange={setTab} items={[
          { key: 'ALL', label: 'Tất cả', count: customers.length },
          { key: 'ACTIVE', label: 'Đang hoạt động', count: activeCount },
          { key: 'LOCKED', label: 'Đã khóa', count: lockedCount }
        ]} />
        <span className="spacer" />
        <SearchBox value={keyword} onChange={setKeyword} placeholder="Tên, SĐT hoặc email" />
      </div>

      {/* Bảng khách, bấm 1 dòng để mở chi tiết ngay bên dưới */}
      <div className="card tbl-wrap">
        <table className="tbl qkh-tbl">
          <thead><tr><th style={{ width: 28 }} /><th>Khách hàng</th><th>Email</th><th>Ngày sinh</th><th>Trạng thái</th></tr></thead>
          <tbody>
            {shown.map(c => [
              <tr key={c.id} className="qkh-line" onClick={() => toggleDetail(c)}>
                <td className="muted"><Icon name="next" size={14} style={openId === c.id ? { transform: 'rotate(90deg)' } : undefined} /></td>
                <td>
                  <div className="row">
                    <span className="avatar">{initials(c.name)}</span>
                    <div><div className="b">{c.name}</div><div className="xs muted">{c.phoneNumber}</div></div>
                  </div>
                </td>
                <td className="ink2">{c.email}</td>
                <td>{date(c.dateOfBirth)}</td>
                <td><span className={'chip ' + (c.active ? 'chip-ok' : 'chip-bad')}>{c.active ? 'Đang hoạt động' : 'Đã khóa'}</span></td>
              </tr>,
              openId === c.id && (
                <tr key={c.id + '-detail'}>
                  <td colSpan={5} className="qkh-detail-cell">
                    <CustomerDetail customer={c} detail={detail} onEdit={() => openForm(c)} onLock={() => toggleLock(c)} />
                  </td>
                </tr>
              )
            ])}
          </tbody>
        </table>
        {loading && <Loading />}
        {!loading && error && <ErrorBox text={error} />}
        {!loading && !error && shown.length === 0 && <Empty text="Không có khách nào khớp." />}
      </div>

      {/* Hộp thoại thêm / sửa khách */}
      {form && (
        <Modal title={form.id ? 'Sửa thông tin khách' : 'Thêm khách'} onClose={() => setForm(null)} footer={<>
          <button type="button" className="btn" onClick={() => setForm(null)}>Hủy</button>
          <button type="submit" form="qkh-form" className="btn btn-primary">Lưu</button>
        </>}>
          <form id="qkh-form" className="grid-form" onSubmit={save}>
            <label><span className="lbl">Họ tên *</span><input className="in" value={form.name} onChange={set('name')} /></label>
            <label><span className="lbl">Số điện thoại *</span><input className="in" type="tel" value={form.phoneNumber} onChange={set('phoneNumber')} /></label>
            <label><span className="lbl">Email {!form.id && '*'}</span><input className="in" type="email" placeholder="ten@email.com" value={form.email} onChange={set('email')} /></label>
            <label><span className="lbl">Ngày sinh</span><input className="in" type="date" value={form.dateOfBirth} onChange={set('dateOfBirth')} /></label>
            <label><span className="lbl">{form.id ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu *'}</span>
              <input className="in" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} /></label>
          </form>
          <ErrorBox text={formErr} />
        </Modal>
      )}

      {toast}
    </div>
  );
}

// Phần chi tiết 1 khách: nút thao tác, số đơn, đã chi, đơn gần đây, địa chỉ
function CustomerDetail({ customer, detail, onEdit, onLock }) {
  const base = useBase();   // '/admin' hoặc '/employee'
  const orders = detail?.orders || [];
  const spent = orders.filter(o => o.status !== 'CANCELLED').reduce((sum, o) => sum + (o.totalPrice || 0), 0);

  return (
    <div className="col qkh-detail">
      <div className="row qkh-head">
        <span className="avatar qkh-big-avatar">{initials(customer.name)}</span>
        <div className="qkh-head-info">
          <h3>{customer.name}</h3>
          <div className="small muted row qkh-head"><span>{customer.phoneNumber}</span><span>{customer.email}</span></div>
        </div>
        <Link to={base + '/tao-don'} className="btn btn-primary btn-sm">Tạo đơn cho khách</Link>
        <button className="btn btn-sm" onClick={onEdit}><Icon name="edit" size={14} />Sửa</button>
        <button className={'btn btn-sm' + (customer.active ? ' btn-danger' : '')} onClick={onLock}>
          {customer.active ? 'Khóa' : 'Mở khóa'}
        </button>
      </div>

      {!detail && <Loading />}
      <ErrorBox text={detail?.error} />
      {detail && !detail.error && (
        <div className="qkh-grid">
          <div className="qkh-box"><span className="xs muted">Số đơn</span><strong>{orders.length}</strong></div>
          <div className="qkh-box"><span className="xs muted">Đã chi</span><strong>{vnd(spent)}</strong></div>

          <div className="col qkh-wide">
            <strong className="xs muted">Đơn gần đây</strong>
            {orders.length === 0 && <span className="small muted">Khách chưa có đơn nào.</span>}
            {[...orders].sort((a, b) => b.id - a.id).slice(0, 3).map(o => (
              <Link key={o.id} to={base + '/don-hang/' + o.id} className="row small qkh-item">
                <span className="mono xs muted">{orderCode(o.id)}</span>
                <span className="b spacer">{o.items?.map(i => i.serviceName).join(', ')}</span>
                <StatusChip status={o.status} />
                <strong>{vnd(o.totalPrice)}</strong>
              </Link>
            ))}
          </div>

          <div className="col" style={{ gap: 6 }}>
            <strong className="xs muted">Địa chỉ</strong>
            {detail.addresses.length === 0 && <span className="small muted">Chưa có địa chỉ.</span>}
            {detail.addresses.map(a => (
              <div key={a.id} className="small qkh-item">
                {a.address}{a.deliveryAreaName && <span className="muted">, {a.deliveryAreaName}</span>}
                {a.isDefault && <> <span className="chip chip-blue">Mặc định</span></>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
