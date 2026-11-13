import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import { PageHeader, Modal, Loading, Empty, ErrorBox, useToast } from '../../components/common/ui';
import { vnd, date, initials } from '../../utils/format';
import { CardTitle } from './KhachChung';

export default function TaiKhoan() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');
  const [toast, showToast] = useToast();

  // Tải thông tin tài khoản mới nhất
  useEffect(() => {
    api.get(`/api/users/${user.id}`).then(setProfile).catch(e => setError(e.message));
  }, [user.id]);

  const doLogout = () => { logout(); navigate('/'); };

  if (error) return <ErrorBox text={error} />;
  if (!profile) return <Loading />;

  return (
    <div className="kh-page">
      <PageHeader title="Tài khoản của tôi" sub="Quản lý thông tin liên hệ, sổ địa chỉ giao nhận và bảo mật tài khoản." />

      <div className="kh-account">
        {/* Cột trái: Thẻ định danh & Lối tắt điều hướng */}
        <aside className="kh-account-side">
          <div className="card kh-card kh-profile-summary">
            <div className="kh-profile-head">
              <span className="kh-avatar">{initials(profile.name)}</span>
              <div className="kh-profile-meta">
                <span className="chip chip-blue">Khách hàng thành viên</span>
                <strong>{profile.name}</strong>
                <span className="small ink2">{profile.phoneNumber || 'Chưa cập nhật SĐT'}</span>
                <span className="xs muted">{profile.email}</span>
              </div>
            </div>

            <nav className="kh-nav" aria-label="Lối tắt tài khoản">
              <Link to="/don-cua-toi">
                <span className="kh-nav-icon"><Icon name="orders" size={17} /></span>
                <span className="spacer">Đơn giặt của tôi</span>
                <Icon name="next" size={16} />
              </Link>
              <Link to="/danh-gia">
                <span className="kh-nav-icon"><Icon name="star" size={17} /></span>
                <span className="spacer">Đánh giá dịch vụ</span>
                <Icon name="next" size={16} />
              </Link>
              <Link to="/ho-tro">
                <span className="kh-nav-icon"><Icon name="help" size={17} /></span>
                <span className="spacer">Hỗ trợ & khiếu nại</span>
                <Icon name="next" size={16} />
              </Link>
            </nav>

            <div className="kh-profile-foot">
              <button type="button" className="btn btn-danger btn-wide" onClick={doLogout}>
                <Icon name="logout" size={16} />Đăng xuất tài khoản
              </button>
            </div>
          </div>
        </aside>

        {/* Cột phải: Chi tiết hồ sơ, Sổ địa chỉ & Bảo mật */}
        <div className="kh-stack">
          <ProfileCard profile={profile} onSaved={setProfile} notify={showToast} />
          <div className="kh-2col">
            <AddressCard customerId={user.id} notify={showToast} />
            <PasswordCard userId={user.id} notify={showToast} />
          </div>
        </div>
      </div>
      {toast}
    </div>
  );
}

// Thông tin cá nhân: xem; bấm Sửa thì mở hộp thoại sửa họ tên, số điện thoại, ngày sinh
function ProfileCard({ profile, onSaved, notify }) {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState(null); // null = hộp sửa đang đóng
  const [err, setErr] = useState('');

  const save = async () => {
    if (!form.name.trim()) { setErr('Nhập họ tên.'); return; }
    if (!/^0\d{9}$/.test(form.phoneNumber)) { setErr('Số điện thoại gồm 10 số, bắt đầu bằng 0.'); return; }
    try {
      const res = await api.put(`/api/users/${user.id}/profile`, {
        name: form.name.trim(), phoneNumber: form.phoneNumber, dateOfBirth: form.dateOfBirth || null
      });
      onSaved(res);
      setUser({ ...user, name: res.name, phoneNumber: res.phoneNumber, roleName: user.roleName });
      setForm(null);
      notify('Đã lưu thông tin cá nhân.');
    } catch (e) { setErr(e.message); }
  };

  const edit = () => { setErr(''); setForm({ name: profile.name || '', phoneNumber: profile.phoneNumber || '', dateOfBirth: profile.dateOfBirth || '' }); };
  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setErr(''); };

  return (
    <section className="card kh-card">
      <CardTitle title="Thông tin cá nhân" sub="Tiệm liên hệ qua số điện thoại này khi shipper tới lấy và giao trả đồ.">
        <button type="button" className="btn btn-sm" onClick={edit}><Icon name="edit" size={15} />Chỉnh sửa</button>
      </CardTitle>

      <dl className="kh-dl">
        <div className="kh-dl-item">
          <dt><Icon name="user" size={14} />Họ và tên</dt>
          <dd>{profile.name || '—'}</dd>
        </div>
        <div className="kh-dl-item">
          <dt><Icon name="phone" size={14} />Số điện thoại</dt>
          <dd className="mono">{profile.phoneNumber || '—'}</dd>
        </div>
        <div className="kh-dl-item">
          <dt><Icon name="info" size={14} />Địa chỉ Email</dt>
          <dd>{profile.email || '—'}</dd>
        </div>
        <div className="kh-dl-item">
          <dt><Icon name="clock" size={14} />Ngày sinh</dt>
          <dd>{date(profile.dateOfBirth) || 'Chưa cập nhật'}</dd>
        </div>
      </dl>

      {form && (
        <Modal title="Sửa thông tin cá nhân" onClose={() => setForm(null)} footer={<>
          <button type="button" className="btn" onClick={() => setForm(null)}>Hủy</button>
          <button type="button" className="btn btn-primary" onClick={save}>Lưu thay đổi</button>
        </>}>
          <div className="grid-form">
            <label><span className="lbl">Họ tên *</span><input className="in" value={form.name} onChange={set('name')} autoComplete="name" /></label>
            <label><span className="lbl">Số điện thoại *</span><input className="in" type="tel" inputMode="numeric" value={form.phoneNumber} onChange={set('phoneNumber')} autoComplete="tel" /></label>
            <label><span className="lbl">Email (cố định)</span><input className="in" value={profile.email} disabled /></label>
            <label><span className="lbl">Ngày sinh</span><input className="in" type="date" value={form.dateOfBirth} onChange={set('dateOfBirth')} /></label>
          </div>
          {form.phoneNumber !== profile.phoneNumber && <p className="small muted">Đổi số điện thoại thì lần đăng nhập sau bạn dùng số mới.</p>}
          <ErrorBox text={err} />
        </Modal>
      )}
    </section>
  );
}

// Sổ địa chỉ: xem, thêm (hộp thoại), xóa (hỏi lại)
function AddressCard({ customerId, notify }) {
  const [addresses, setAddresses] = useState(null);
  const [areas, setAreas] = useState([]);
  const [form, setForm] = useState(null); // null = hộp thêm đang đóng
  const [err, setErr] = useState('');

  const load = () => api.get(`/api/customers/${customerId}/addresses`).then(setAddresses).catch(e => setErr(e.message));

  useEffect(() => {
    load();
    api.get('/api/delivery-areas?activeOnly=true').then(setAreas).catch(() => {});
  }, [customerId]);

  const feeOf = (areaId) => areas.find(a => a.id === areaId)?.feePerTurn;
  const set = (k, v) => { setForm({ ...form, [k]: v }); setErr(''); };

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
    if (!window.confirm('Xóa địa chỉ này khỏi sổ?')) return;
    try {
      await api.del(`/api/customers/${customerId}/addresses/${id}`);
      await load();
      notify('Đã xóa địa chỉ.');
    } catch (e) { setErr(e.message); }
  };

  return (
    <section className="card kh-card">
      <CardTitle title="Sổ địa chỉ" sub="Địa chỉ mặc định được tự động điền khi đặt lịch lấy đồ.">
        <button type="button" className="btn btn-sm btn-primary" onClick={() => { setErr(''); setForm({ address: '', deliveryAreaId: '', isDefault: false }); }}>
          <Icon name="plus" size={15} />Thêm địa chỉ
        </button>
      </CardTitle>

      {!addresses && !err && <Loading />}
      {addresses?.length === 0 && (
        <div className="kh-empty-box">
          <Empty text="Bạn chưa lưu địa chỉ giao nhận nào." />
        </div>
      )}
      {addresses?.length > 0 && (
        <div className="kh-addr-list">
          {addresses.map(a => (
            <div key={a.id} className={'kh-addr' + (a.isDefault ? ' is-default' : '')}>
              <span className="kh-addr-pin"><Icon name="map" size={18} /></span>
              <span className="kh-grow">
                <span className="row">
                  <strong>{a.deliveryAreaName || 'Khu vực giao nhận'}</strong>
                  {a.isDefault && <span className="chip chip-blue">Mặc định</span>}
                </span>
                <span className="kh-addr-text">{a.address}</span>
                {feeOf(a.deliveryAreaId) !== undefined && (
                  <span className="xs muted">Phí giao nhận: {vnd(feeOf(a.deliveryAreaId))} mỗi lượt</span>
                )}
              </span>
              {!a.isDefault && (
                <button type="button" className="btn btn-sm btn-quiet" aria-label="Xóa địa chỉ" title="Xóa địa chỉ" onClick={() => remove(a.id)}>
                  <Icon name="trash" size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {!form && <ErrorBox text={err} />}
      <p className="xs muted kh-foot-hint">Địa chỉ mặc định được bảo vệ để tránh xóa nhầm.</p>

      {form && (
        <Modal title="Thêm địa chỉ giao nhận" onClose={() => setForm(null)} footer={<>
          <button type="button" className="btn" onClick={() => setForm(null)}>Hủy</button>
          <button type="button" className="btn btn-primary" onClick={save}>Lưu địa chỉ</button>
        </>}>
          <label>
            <span className="lbl">Khu vực giao nhận *</span>
            <select className="in" value={form.deliveryAreaId} onChange={e => set('deliveryAreaId', e.target.value)}>
              <option value="">Chọn phường / khu vực</option>
              {areas.map(a => <option key={a.id} value={a.id}>{a.name} ({vnd(a.feePerTurn)}/lượt)</option>)}
            </select>
          </label>
          <label>
            <span className="lbl">Số nhà, tên đường *</span>
            <input className="in" value={form.address} onChange={e => set('address', e.target.value)} placeholder="VD: 18 Quang Trung, Phường 10" autoComplete="street-address" />
          </label>
          <label className="check">
            <input type="checkbox" checked={form.isDefault} onChange={e => set('isDefault', e.target.checked)} />
            <span>Đặt làm địa chỉ nhận/giao đồ mặc định</span>
          </label>
          <ErrorBox text={err} />
        </Modal>
      )}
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
    <section className="card kh-card">
      <CardTitle title="Đổi mật khẩu" sub="Cập nhật mật khẩu định kỳ để bảo vệ tài khoản của bạn." />
      <div className="kh-pw-form">
        <label>
          <span className="lbl">Mật khẩu mới</span>
          <input className="in" type={show ? 'text' : 'password'} value={pw.next} onChange={set('next')} placeholder="Nhập ít nhất 6 ký tự" autoComplete="new-password" />
        </label>
        <label>
          <span className="lbl">Nhập lại mật khẩu mới</span>
          <input className="in" type={show ? 'text' : 'password'} value={pw.again} onChange={set('again')} placeholder="Nhập lại mật khẩu vừa gõ" autoComplete="new-password" />
        </label>
        <label className="check">
          <input type="checkbox" checked={show} onChange={e => setShow(e.target.checked)} />
          <span>Hiển thị mật khẩu</span>
        </label>
        <ErrorBox text={err} />
        <div className="kh-pw-actions">
          <button type="button" className="btn btn-primary" onClick={change}>Cập nhật mật khẩu</button>
        </div>
      </div>
    </section>
  );
}
