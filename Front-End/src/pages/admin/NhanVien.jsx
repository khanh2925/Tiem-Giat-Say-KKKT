import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import Icon from '../../components/common/Icon';
import { PageHeader, Tabs, SearchBox, Modal, Loading, Empty, ErrorBox, useToast } from '../../components/common/ui';
import { WORK_SHIFT, WORK_STATUS, ROLE_LABEL } from '../../constants/status';
import { date, initials } from '../../utils/format';
import './NhanVien.css';

// Backend chưa có API danh sách vai trò, nên ghi sẵn id theo bảng role trong DB
const ROLES = [{ id: 1, name: 'ADMIN' }, { id: 2, name: 'STAFF' }, { id: 3, name: 'SHIPPER' }];
const STATUS_CHIP = { ACTIVE: 'chip-ok', PROBATION: 'chip-warn', INACTIVE: 'chip-gray' };
const EMPTY_FORM = { name: '', phoneNumber: '', email: '', password: '', roleId: 2, shift: 'MORNING', joinDate: '', workStatus: 'PROBATION', address: '' };

// Màn quản lý nhân viên: thẻ nhân viên bên trái, bảng phân ca bên phải, thêm/sửa trong hộp thoại
export default function NhanVien() {
  const [employees, setEmployees] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [shiftFilter, setShiftFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);      // null = không mở form; có id = đang sửa
  const [formErr, setFormErr] = useState('');
  const [toast, showToast] = useToast();

  useEffect(() => { load(); }, []);

  function load() {
    api.get('/api/employees')
      .then(data => { setEmployees(data); setError(''); })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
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
    } catch (err) { showToast(err.message, true); }
  }

  // Lọc theo từ khóa, vai trò, ca
  const kw = keyword.trim().toLowerCase();
  const shown = employees.filter(e =>
    (roleFilter === 'ALL' || e.roleName === roleFilter) &&
    (!shiftFilter || e.shift === shiftFilter) &&
    (!kw || e.name?.toLowerCase().includes(kw) || e.phoneNumber?.includes(kw)));
  const working = employees.filter(e => e.workStatus !== 'INACTIVE');
  const roleTabs = [{ key: 'ALL', label: 'Tất cả', count: employees.length },
    ...ROLES.map(r => ({ key: r.name, label: ROLE_LABEL[r.name], count: employees.filter(e => e.roleName === r.name).length }))];
  const set = (field) => (ev) => setForm({ ...form, [field]: ev.target.value });

  return (
    <div className="page">
      <PageHeader title="Nhân viên" sub="Thông tin, vai trò và ca làm của nhân viên">
        <button className="btn btn-primary" onClick={() => openForm(null)}><Icon name="plus" size={16} />Thêm nhân viên</button>
      </PageHeader>

      {/* Lọc vai trò (kèm số lượng), ca và ô tìm */}
      <div className="toolbar">
        <Tabs items={roleTabs} value={roleFilter} onChange={setRoleFilter} />
        <span className="spacer" />
        <select className="in nv-select" value={shiftFilter} onChange={e => setShiftFilter(e.target.value)} aria-label="Lọc theo ca">
          <option value="">Mọi ca làm</option>
          {Object.entries(WORK_SHIFT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <SearchBox value={keyword} onChange={setKeyword} placeholder="Tên hoặc SĐT" />
      </div>

      <div className="nv-layout">
        {/* Thẻ nhân viên */}
        <section className="nv-cards">
          {loading && <Loading />}
          {!loading && <ErrorBox text={error} />}
          {!loading && !error && shown.length === 0 && <Empty text="Không có nhân viên nào khớp." />}
          {shown.map(e => {
            const quit = e.workStatus === 'INACTIVE';
            return (
              <div key={e.id} className={'card col nv-card' + (quit ? ' off' : '')}>
                <div className="row">
                  <span className={'avatar nv-avatar nv-' + e.roleName}>{initials(e.name)}</span>
                  <div><div className="nv-name">{e.name}</div><div className="small muted">{e.phoneNumber}</div></div>
                </div>
                <div className="row">
                  <span className={'chip chip-gray nv-' + e.roleName}>{ROLE_LABEL[e.roleName] || 'Chưa có vai trò'}</span>
                  <span className={'chip ' + (STATUS_CHIP[e.workStatus] || 'chip-gray')}>{WORK_STATUS[e.workStatus] || e.workStatus}</span>
                </div>
                <div className="row small ink2 nv-between">
                  <span className="b">{WORK_SHIFT[e.shift] || 'Chưa xếp ca'}</span>
                  {e.joinDate && <span>Vào làm {date(e.joinDate)}</span>}
                </div>
                <div className="row">
                  <button className="btn btn-sm" onClick={() => openForm(e)}><Icon name="edit" size={14} />Sửa</button>
                  <button className={'btn btn-sm' + (quit ? '' : ' btn-danger')} onClick={() => toggleWork(e)}>
                    {quit ? 'Đi làm lại' : 'Cho nghỉ'}
                  </button>
                </div>
              </div>
            );
          })}
        </section>

        {/* Cột phải: ai đang làm ca nào */}
        <aside className="card card-pad col nv-side">
          <h3 className="section-title">Phân ca</h3>
          {Object.entries(WORK_SHIFT).map(([k, v]) => (
            <div key={k} className="col nv-shift">
              <span className="b">{v}</span>
              <span className="small ink2">{working.filter(e => e.shift === k).map(e => e.name).join(', ') || 'Chưa có ai'}</span>
            </div>
          ))}
          <p className="small muted">Bấm "Sửa" trên thẻ nhân viên để đổi vai trò hoặc ca làm việc.</p>
        </aside>
      </div>

      {/* Hộp thoại thêm / sửa nhân viên */}
      {form && (
        <Modal title={form.id ? 'Sửa nhân viên' : 'Thêm nhân viên'} onClose={() => setForm(null)} footer={<>
          <button type="button" className="btn" onClick={() => setForm(null)}>Hủy</button>
          <button type="submit" form="nv-form" className="btn btn-primary">Lưu</button>
        </>}>
          <form id="nv-form" className="grid-form" onSubmit={save}>
            <label><span className="lbl">Họ tên *</span><input className="in" value={form.name} onChange={set('name')} /></label>
            <label><span className="lbl">Số điện thoại *</span><input className="in" type="tel" value={form.phoneNumber} onChange={set('phoneNumber')} /></label>
            <label><span className="lbl">Email * (dùng để đăng nhập)</span><input className="in" type="email" placeholder="ten@kkkt.vn" value={form.email} onChange={set('email')} /></label>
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
          </form>
          <ErrorBox text={formErr} />
        </Modal>
      )}

      {toast}
    </div>
  );
}
