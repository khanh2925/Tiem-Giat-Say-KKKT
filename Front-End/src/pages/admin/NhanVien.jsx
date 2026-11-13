import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import Icon from '../../components/common/Icon';
import { WORK_SHIFT, WORK_STATUS, ROLE_LABEL } from '../../constants/status';
import { date, initials } from '../../utils/format';

// Backend chưa có API danh sách vai trò, nên ghi sẵn id theo bảng role trong DB
const ROLES = [{ id: 1, name: 'ADMIN' }, { id: 2, name: 'STAFF' }, { id: 3, name: 'SHIPPER' }];
// Màu ảnh đại diện theo vai trò
const ROLE_COLOR = { ADMIN: ['var(--vio-bg)', 'var(--vio-ink)'], STAFF: ['var(--accent-soft)', 'var(--accent)'], SHIPPER: ['var(--warn-bg)', 'var(--warn-ink)'] };
const STATUS_CHIP = { ACTIVE: 'chip-ok', PROBATION: 'chip-warn', INACTIVE: 'chip-gray' };
const EMPTY_FORM = { name: '', phoneNumber: '', email: '', password: '', roleId: 2, shift: 'MORNING', joinDate: '', workStatus: 'PROBATION', address: '' };

// Màn quản lý nhân viên: thẻ nhân viên bên trái, form thêm/sửa bên phải
export default function NhanVien() {
  const [employees, setEmployees] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [shiftFilter, setShiftFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);      // null = không mở form; có id = đang sửa
  const [formErr, setFormErr] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => { load(); }, []);

  function load() {
    api.get('/api/employees')
      .then(data => { setEmployees(data); setError(''); })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  }

  function openForm(e) {
    setFormErr('');
    setForm(e ? {
      id: e.id, name: e.name || '', phoneNumber: e.phoneNumber || '', email: e.email || '', password: '',
      roleId: e.roleId || 2, shift: e.shift || 'MORNING', joinDate: e.joinDate || '', workStatus: e.workStatus || 'ACTIVE', address: e.address || ''
    } : { ...EMPTY_FORM, joinDate: new Date().toLocaleDateString('sv-SE') }); // sv-SE cho ra dạng 2026-11-13
  }

  // Lưu: có id thì PUT, chưa có thì POST
  async function save(ev) {
    ev.preventDefault();
    if (!form.name.trim() || !form.phoneNumber.trim() || !form.email.trim()) return setFormErr('Vui lòng nhập họ tên, số điện thoại và email');
    const { id, ...body } = form;
    try {
      if (id) await api.put('/api/employees/' + id, { ...body, joinDate: body.joinDate || null });
      else await api.post('/api/employees', { ...body, joinDate: body.joinDate || null });
      showToast(id ? 'Đã lưu thông tin nhân viên' : 'Đã thêm nhân viên');
      setForm(null);
      load();
    } catch (err) { setFormErr(err.message); }
  }

  // Cho nghỉ (DELETE: backend chuyển sang Đã nghỉ) hoặc cho làm lại
  async function toggleWork(e) {
    const quitting = e.workStatus !== 'INACTIVE';
    if (!window.confirm(quitting ? `Cho ${e.name} nghỉ việc?` : `Cho ${e.name} đi làm lại?`)) return;
    try {
      if (quitting) await api.del('/api/employees/' + e.id);
      else await api.put('/api/employees/' + e.id, { active: true, workStatus: 'ACTIVE' });
      showToast(quitting ? 'Đã chuyển sang Đã nghỉ' : 'Nhân viên đã đi làm lại');
      load();
    } catch (err) { showToast(err.message); }
  }

  // Lọc theo từ khoá, vai trò, ca
  const kw = keyword.trim().toLowerCase();
  const shown = employees.filter(e =>
    (roleFilter === 'ALL' || e.roleName === roleFilter) &&
    (!shiftFilter || e.shift === shiftFilter) &&
    (!kw || e.name?.toLowerCase().includes(kw) || e.phoneNumber?.includes(kw)));
  const working = employees.filter(e => e.workStatus !== 'INACTIVE');
  const set = (field) => (ev) => setForm({ ...form, [field]: ev.target.value });

  return (
    <div className="page">
      <div className="page-head">
        <h1>Nhân viên</h1>
        <span className="spacer" />
        <label className="row" style={{ position: 'relative', width: 260, maxWidth: '100%' }}>
          <span className="sr">Tìm kiếm</span>
          <Icon name="search" size={16} style={{ position: 'absolute', left: 12, color: 'var(--muted)' }} />
          <input className="in" type="search" style={{ paddingLeft: 36 }} placeholder="Tên hoặc SĐT" value={keyword} onChange={e => setKeyword(e.target.value)} />
        </label>
        <button className="btn btn-primary" onClick={() => openForm(null)}><Icon name="plus" size={16} />Thêm nhân viên</button>
      </div>

      {/* Lọc vai trò (kèm số lượng) và ca */}
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <div className="tabs">
          {['ALL', ...ROLES.map(r => r.name)].map(r => (
            <button key={r} className={'tab' + (roleFilter === r ? ' on' : '')} onClick={() => setRoleFilter(r)}>
              {r === 'ALL' ? 'Tất cả' : ROLE_LABEL[r]}
              <span className="muted xs">{r === 'ALL' ? employees.length : employees.filter(e => e.roleName === r).length}</span>
            </button>
          ))}
        </div>
        <span className="spacer" />
        <select className="in" style={{ width: 180 }} value={shiftFilter} onChange={e => setShiftFilter(e.target.value)} aria-label="Lọc theo ca">
          <option value="">Mọi ca làm</option>
          {Object.entries(WORK_SHIFT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        {/* Thẻ nhân viên */}
        <section style={{ flex: '3 1 520px', minWidth: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 14 }}>
          {loading && <div className="empty">Đang tải…</div>}
          {!loading && error && <div className="empty err">{error}</div>}
          {!loading && !error && shown.length === 0 && <div className="empty card">Không có nhân viên nào khớp.</div>}
          {shown.map(e => {
            const [bg, ink] = ROLE_COLOR[e.roleName] || ['var(--paper-2)', 'var(--ink-2)'];
            return (
              <div key={e.id} className="card col" style={{ padding: 16, borderRadius: 16, gap: 12, opacity: e.workStatus === 'INACTIVE' ? 0.65 : 1 }}>
                <div className="row" style={{ gap: 12 }}>
                  <span className="avatar" style={{ width: 48, height: 48, fontSize: 15, background: bg, color: ink }}>{initials(e.name)}</span>
                  <div style={{ minWidth: 0 }}><strong style={{ fontSize: 16, fontWeight: 600 }}>{e.name}</strong><div className="small muted">{e.phoneNumber}</div></div>
                </div>
                <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
                  <span className="chip" style={{ background: bg, color: ink }}>{ROLE_LABEL[e.roleName] || 'Chưa có vai trò'}</span>
                  <span className={'chip ' + (STATUS_CHIP[e.workStatus] || 'chip-gray')}>{WORK_STATUS[e.workStatus] || e.workStatus}</span>
                </div>
                <div className="row small ink2" style={{ justifyContent: 'space-between' }}>
                  <strong className="b">{WORK_SHIFT[e.shift] || 'Chưa xếp ca'}</strong>
                  {e.joinDate && <span>Vào làm {date(e.joinDate)}</span>}
                </div>
                <div className="row" style={{ gap: 6 }}>
                  <button className="btn btn-sm" onClick={() => openForm(e)}><Icon name="edit" size={14} />Sửa</button>
                  <button className={'btn btn-sm' + (e.workStatus !== 'INACTIVE' ? ' btn-danger' : '')} onClick={() => toggleWork(e)}>
                    {e.workStatus !== 'INACTIVE' ? 'Cho nghỉ' : 'Đi làm lại'}
                  </button>
                </div>
              </div>
            );
          })}
        </section>

        {/* Cột phải: form thêm/sửa, hoặc ca hôm nay khi không mở form */}
        <aside className="card card-pad" style={{ flex: '1 1 300px', minWidth: 0, borderColor: form ? 'var(--accent)' : 'var(--rule)' }}>
          {form ? (
            <form className="col" style={{ gap: 12 }} onSubmit={save}>
              <h3>{form.id ? 'Sửa nhân viên' : 'Thêm nhân viên'}</h3>
              <label><span className="lbl">Họ tên *</span><input className="in" value={form.name} onChange={set('name')} /></label>
              <label><span className="lbl">Số điện thoại *</span><input className="in" type="tel" value={form.phoneNumber} onChange={set('phoneNumber')} /></label>
              <label><span className="lbl">Email *</span><input className="in" type="email" placeholder="ten@kkkt.vn" value={form.email} onChange={set('email')} />
                <span className="xs muted">Dùng để cấp tài khoản đăng nhập</span></label>
              <label><span className="lbl">{form.id ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu *'}</span>
                <input className="in" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} /></label>
              <label><span className="lbl">Vai trò *</span>
                <select className="in" value={form.roleId} onChange={ev => setForm({ ...form, roleId: Number(ev.target.value) })}>
                  {ROLES.map(r => <option key={r.id} value={r.id}>{ROLE_LABEL[r.name]}</option>)}
                </select></label>
              <label><span className="lbl">Ca làm việc</span>
                <select className="in" value={form.shift} onChange={set('shift')}>
                  {Object.entries(WORK_SHIFT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select></label>
              <label><span className="lbl">Tình trạng</span>
                <select className="in" value={form.workStatus} onChange={set('workStatus')}>
                  {Object.entries(WORK_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select></label>
              <label><span className="lbl">Ngày vào làm</span><input className="in" type="date" value={form.joinDate} onChange={set('joinDate')} /></label>
              <label><span className="lbl">Địa chỉ</span><input className="in" value={form.address} onChange={set('address')} /></label>
              {formErr && <p className="err" role="alert">{formErr}</p>}
              <div className="row">
                <button className="btn btn-primary">Lưu</button>
                <button type="button" className="btn" onClick={() => setForm(null)}>Huỷ</button>
              </div>
            </form>
          ) : (
            <div className="col" style={{ gap: 10 }}>
              <h3>Phân ca</h3>
              {Object.entries(WORK_SHIFT).map(([k, v]) => (
                <div key={k} className="col" style={{ gap: 2, padding: '10px 12px', borderRadius: 12, background: 'var(--paper-2)' }}>
                  <span className="b">{v}</span>
                  <span className="small ink2">{working.filter(e => e.shift === k).map(e => e.name).join(', ') || 'Chưa có ai'}</span>
                </div>
              ))}
              <p className="small muted">Bấm "Sửa" trên thẻ nhân viên để đổi vai trò hoặc ca làm việc.</p>
            </div>
          )}
        </aside>
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
