import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import { vnd, date, initials } from '../../utils/format';
import './KhachTrang.css';

export default function TaiKhoan() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Tải thông tin tài khoản mới nhất
  useEffect(() => {
    api.get(`/api/users/${user.id}`).then(setProfile).catch(e => setError(e.message));
  }, [user.id]);

  // Hiện thông báo ngắn 3 giây
  const notify = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };
  const doLogout = () => { logout(); navigate('/'); };

  if (error) return <p className="err">{error}</p>;
  if (!profile) return <p className="empty">Đang tải…</p>;

  return (
    <div className="col" style={{ gap: 16 }}>
      <h1>Tài khoản của tôi</h1>
      <div className="kh-account">
        <aside className="col" style={{ gap: 16 }}>
          <div className="card card-pad row" style={{ gap: 14 }}>
            <span className="kh-avatar">{initials(profile.name)}</span>
            <span className="col" style={{ gap: 0, minWidth: 0 }}>
              <strong>{profile.name}</strong>
              <span className="small ink2">{profile.phoneNumber}</span>
              <span className="xs muted">{profile.email}</span>
            </span>
          </div>
          <nav className="card kh-nav" aria-label="Lối tắt tài khoản">
            <Link to="/don-cua-toi"><Icon name="orders" /><span className="spacer">Đơn của tôi</span><Icon name="next" size={16} /></Link>
            <Link to="/danh-gia"><Icon name="star" /><span className="spacer">Đánh giá của tôi</span><Icon name="next" size={16} /></Link>
            <Link to="/ho-tro"><Icon name="help" /><span className="spacer">Hỗ trợ</span><Icon name="next" size={16} /></Link>
          </nav>
          <button className="btn btn-danger" onClick={doLogout}><Icon name="logout" size={16} />Đăng xuất</button>
        </aside>

        <div className="col" style={{ gap: 16 }}>
          <ProfileCard profile={profile} onSaved={setProfile} notify={notify} />
          <div className="kh-2col">
            <AddressCard customerId={user.id} notify={notify} />
            <PasswordCard userId={user.id} notify={notify} />
          </div>
        </div>
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

// Thông tin cá nhân: xem / sửa họ tên, số điện thoại, ngày sinh
function ProfileCard({ profile, onSaved, notify }) {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState(null); // null = đang xem, object = đang sửa
  const [err, setErr] = useState('');

  const save = async () => {
    if (!form.name.trim()) { setErr('Nhập họ tên.'); return; }
    if (!/^0\d{9}$/.test(form.phoneNumber)) { setErr('Số điện thoại gồm 10 số, bắt đầu bằng 0.'); return; }
    try {
      const res = await api.put(`/api/users/${user.id}/profile`, {
        name: form.name.trim(), phoneNumber: form.phoneNumber, dateOfBirth: form.dateOfBirth || null
      });
      onSaved(res);
      setUser({ ...user, name: res.name, phoneNumber: res.phoneNumber, roleName: user.roleName }); // giữ vai trò khi cập nhật
      setForm(null);
      notify('Đã lưu thông tin cá nhân.');
    } catch (e) { setErr(e.message); }
  };

  const edit = () => { setErr(''); setForm({ name: profile.name || '', phoneNumber: profile.phoneNumber || '', dateOfBirth: profile.dateOfBirth || '' }); };
  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setErr(''); };

  return (
    <section className="card card-pad col" style={{ gap: 16 }}>
      <div className="row" style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div className="spacer">
          <h2 style={{ fontSize: 18 }}>Thông tin cá nhân</h2>
          <span className="small muted">Tiệm gọi số điện thoại này khi tới lấy và giao đồ.</span>
        </div>
        {!form && <button className="btn btn-sm" onClick={edit}><Icon name="edit" size={16} />Sửa thông tin</button>}
      </div>

      {!form ? (
        <dl className="kh-dl">
          <div><dt>Họ tên</dt><dd>{profile.name}</dd></div>
          <div><dt>Số điện thoại</dt><dd>{profile.phoneNumber || '—'}</dd></div>
          <div><dt>Email</dt><dd style={{ overflowWrap: 'anywhere' }}>{profile.email}</dd></div>
          <div><dt>Ngày sinh</dt><dd>{date(profile.dateOfBirth) || '—'}</dd></div>
        </dl>
      ) : (
        <>
          <div className="grid-form">
            <label><span className="lbl">Họ tên *</span><input className="in" value={form.name} onChange={set('name')} autoComplete="name" /></label>
            <label><span className="lbl">Số điện thoại *</span><input className="in" type="tel" inputMode="numeric" value={form.phoneNumber} onChange={set('phoneNumber')} autoComplete="tel" /></label>
            <label><span className="lbl">Email (không đổi được)</span><input className="in" value={profile.email} disabled /></label>
            <label><span className="lbl">Ngày sinh</span><input className="in" type="date" value={form.dateOfBirth} onChange={set('dateOfBirth')} /></label>
          </div>
          {form.phoneNumber !== profile.phoneNumber && <p className="small muted">Đổi số điện thoại thì lần đăng nhập sau bạn dùng số mới.</p>}
          {err && <p className="err" role="alert">{err}</p>}
          <div className="row">
            <button className="btn btn-primary" onClick={save}>Lưu thay đổi</button>
            <button className="btn" onClick={() => setForm(null)}>Hủy</button>
          </div>
        </>
      )}
    </section>
  );
}

// Sổ địa chỉ: xem, thêm, xóa
function AddressCard({ customerId, notify }) {
  const [addresses, setAddresses] = useState(null);
  const [areas, setAreas] = useState([]);
  const [form, setForm] = useState(null); // null = không mở form thêm
  const [err, setErr] = useState('');
  const [confirmId, setConfirmId] = useState(null); // địa chỉ đang hỏi xác nhận xóa

  const load = () => api.get(`/api/customers/${customerId}/addresses`).then(setAddresses).catch(e => setErr(e.message));

  useEffect(() => {
    load();
    api.get('/api/delivery-areas?activeOnly=true').then(setAreas).catch(() => {});
  }, [customerId]);

  const feeOf = (areaId) => areas.find(a => a.id === areaId)?.feePerTurn;

  const save = async () => {
    if (!form.deliveryAreaId) { setErr('Chọn khu vực giao nhận.'); return; }
    if (!form.address.trim()) { setErr('Nhập số nhà, tên đường.'); return; }
    try {
      await api.post(`/api/customers/${customerId}/addresses`, { ...form, address: form.address.trim(), deliveryAreaId: Number(form.deliveryAreaId) });
      setForm(null);
      await load();
      notify('Đã thêm địa chỉ.');
    } catch (e) { setErr(e.message); }
  };

  const remove = async (id) => {
    try {
      await api.del(`/api/customers/${customerId}/addresses/${id}`);
      setConfirmId(null);
      await load();
      notify('Đã xóa địa chỉ.');
    } catch (e) { setErr(e.message); }
  };

  return (
    <section className="card card-pad col" style={{ gap: 12 }}>
      <div className="row" style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div className="spacer">
          <h2 style={{ fontSize: 18 }}>Sổ địa chỉ</h2>
          <span className="small muted">Địa chỉ mặc định được chọn sẵn khi đặt lịch lấy đồ.</span>
        </div>
        {!form && <button className="btn btn-sm" onClick={() => { setErr(''); setForm({ address: '', deliveryAreaId: '', isDefault: false }); }}><Icon name="plus" size={16} />Thêm địa chỉ</button>}
      </div>

      {!addresses && <p className="small muted">Đang tải…</p>}
      {addresses?.length === 0 && <p className="small muted">Chưa có địa chỉ nào.</p>}
      {addresses?.map(a => (
        <div key={a.id} className="kh-addr">
          <Icon name="map" style={{ color: 'var(--accent-2)', marginTop: 2 }} />
          <div className="spacer col" style={{ gap: 2 }}>
            <span className="row">
              <strong>{a.deliveryAreaName || 'Chưa chọn khu vực'}</strong>
              {a.isDefault && <span className="chip chip-blue">Mặc định</span>}
            </span>
            <span>{a.address}</span>
            {feeOf(a.deliveryAreaId) !== undefined && <span className="xs muted">Phí giao nhận {vnd(feeOf(a.deliveryAreaId))} / lượt</span>}
            {confirmId === a.id && (
              <span className="row" style={{ marginTop: 6, flexWrap: 'wrap' }}>
                <span className="small">Xóa địa chỉ này khỏi sổ?</span>
                <button className="btn btn-sm" onClick={() => setConfirmId(null)}>Giữ lại</button>
                <button className="btn btn-sm btn-danger" onClick={() => remove(a.id)}>Xóa</button>
              </span>
            )}
          </div>
          {!a.isDefault && confirmId !== a.id && (
            <button className="btn btn-sm btn-quiet" aria-label="Xóa địa chỉ" title="Xóa địa chỉ" onClick={() => setConfirmId(a.id)}><Icon name="trash" size={16} /></button>
          )}
        </div>
      ))}

      {/* Form thêm địa chỉ */}
      {form && (
        <div className="col" style={{ gap: 12, padding: 14, borderRadius: 10, background: 'var(--paper-2)' }}>
          <h3>Địa chỉ mới</h3>
          <label>
            <span className="lbl">Khu vực giao nhận *</span>
            <select className="in" value={form.deliveryAreaId} onChange={e => { setForm({ ...form, deliveryAreaId: e.target.value }); setErr(''); }}>
              <option value="">Chọn phường</option>
              {areas.map(a => <option key={a.id} value={a.id}>{a.name} · {vnd(a.feePerTurn)}/lượt</option>)}
            </select>
          </label>
          <label>
            <span className="lbl">Số nhà, tên đường *</span>
            <input className="in" value={form.address} onChange={e => { setForm({ ...form, address: e.target.value }); setErr(''); }} placeholder="VD: 18 Quang Trung" autoComplete="street-address" />
          </label>
          <label className="row small">
            <input type="checkbox" checked={form.isDefault} onChange={e => setForm({ ...form, isDefault: e.target.checked })} />
            Đặt làm địa chỉ mặc định
          </label>
          {err && <p className="err" role="alert">{err}</p>}
          <div className="row">
            <button className="btn btn-primary btn-sm" onClick={save}>Lưu địa chỉ</button>
            <button className="btn btn-sm" onClick={() => setForm(null)}>Hủy</button>
          </div>
        </div>
      )}
      {!form && err && <p className="err" role="alert">{err}</p>}
      <p className="xs muted">Không xóa được địa chỉ mặc định.</p>
    </section>
  );
}

// Đổi mật khẩu: gửi mật khẩu mới qua API cập nhật hồ sơ
function PasswordCard({ userId, notify }) {
  const [pw, setPw] = useState({ next: '', again: '' });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');

  const change = async () => {
    if (pw.next.length < 6) { setErr('Mật khẩu mới cần ít nhất 6 ký tự.'); return; }
    if (pw.next !== pw.again) { setErr('Hai ô mật khẩu mới chưa khớp.'); return; }
    try {
      await api.put(`/api/users/${userId}/profile`, { password: pw.next });
      setPw({ next: '', again: '' });
      notify('Đã đổi mật khẩu. Lần đăng nhập sau dùng mật khẩu mới.');
    } catch (e) { setErr(e.message); }
  };

  const set = (k) => (e) => { setPw({ ...pw, [k]: e.target.value }); setErr(''); };

  return (
    <section className="card card-pad col" style={{ gap: 12 }}>
      <div>
        <h2 style={{ fontSize: 18 }}>Đổi mật khẩu</h2>
        <span className="small muted">Áp dụng từ lần đăng nhập sau.</span>
      </div>
      <label><span className="lbl">Mật khẩu mới</span><input className="in" type={show ? 'text' : 'password'} value={pw.next} onChange={set('next')} placeholder="Ít nhất 6 ký tự" autoComplete="new-password" /></label>
      <label><span className="lbl">Nhập lại mật khẩu mới</span><input className="in" type={show ? 'text' : 'password'} value={pw.again} onChange={set('again')} autoComplete="new-password" /></label>
      <label className="row small"><input type="checkbox" checked={show} onChange={e => setShow(e.target.checked)} />Hiện mật khẩu</label>
      {err && <p className="err" role="alert">{err}</p>}
      <div><button className="btn btn-primary" onClick={change}>Đổi mật khẩu</button></div>
    </section>
  );
}
