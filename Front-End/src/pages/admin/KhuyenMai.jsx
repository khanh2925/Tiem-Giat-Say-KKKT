import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { date } from '../../utils/format';

const TODAY = new Date().toLocaleDateString('sv-SE'); // "2026-11-13" theo giờ máy
const EMPTY = { name: '', discount: '10', kg: '', startDate: TODAY, endDate: '', active: true };

// Trạng thái 1 chương trình: tạm dừng / hết hạn / sắp chạy / đang chạy
function stateOf(p) {
  if (!p.active) return 'off';
  if (p.endDate < TODAY) return 'exp';
  if (p.startDate > TODAY) return 'soon';
  return 'run';
}
const STATE = {
  run: { label: 'Đang chạy', bg: 'var(--grad-brand)', ink: 'var(--on-accent)' },
  soon: { label: 'Sắp chạy', bg: 'var(--sun)', ink: 'var(--sun-ink)' },
  off: { label: 'Tạm dừng', bg: 'var(--paper-2)', ink: 'var(--ink-2)' },
  exp: { label: 'Hết hạn', bg: 'var(--bad-bg)', ink: 'var(--bad-ink)' }
};
const FILTERS = [['all', 'Tất cả'], ['run', 'Đang chạy'], ['off', 'Tạm dừng'], ['exp', 'Hết hạn']];

export default function KhuyenMai() {
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null);     // null = đóng form
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  function load() {
    api.get('/api/promotions')
      .then(setPromos)
      .catch(e => flash(e.message))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  function flash(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  }

  // Lọc theo ô tìm và nút trạng thái
  const found = promos.filter(p => p.name.toLowerCase().includes(q.trim().toLowerCase()));
  const shown = found.filter(p => filter === 'all' || stateOf(p) === filter);

  function openAdd() { setEditId(null); setForm(EMPTY); setError(''); }
  function openEdit(p) {
    setEditId(p.id);
    setForm({ name: p.name, discount: String(p.discount), kg: p.kg ? String(p.kg) : '', startDate: p.startDate, endDate: p.endDate, active: p.active });
    setError('');
  }

  // Kiểm tra nhanh rồi gửi đúng PromotionRequest
  async function save() {
    const discount = Number(form.discount);
    if (!form.name.trim()) return setError('Chưa nhập tên chương trình.');
    if (!(discount > 0 && discount <= 100)) return setError('Mức giảm từ 1% đến 100%.');
    if (!form.startDate || !form.endDate) return setError('Chọn đủ ngày bắt đầu và ngày kết thúc.');
    if (form.endDate < form.startDate) return setError('Ngày kết thúc phải sau ngày bắt đầu.');
    const body = { name: form.name.trim(), discount, kg: Number(form.kg) || 0, startDate: form.startDate, endDate: form.endDate, active: form.active };
    try {
      if (editId) await api.put('/api/promotions/' + editId, body);
      else await api.post('/api/promotions', body);
      flash(editId ? 'Đã lưu thay đổi' : 'Đã tạo khuyến mãi');
      setForm(null);
      load();
    } catch (e) { setError(e.message); }
  }

  async function toggle(p) {
    try { await api.put('/api/promotions/' + p.id + '/toggle-active'); load(); }
    catch (e) { flash(e.message); }
  }

  async function remove(p) {
    if (!window.confirm('Xóa khuyến mãi "' + p.name + '"?')) return;
    try { await api.del('/api/promotions/' + p.id); flash('Đã xóa'); load(); }
    catch (e) { flash(e.message); }
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div className="page">
      <div className="page-head">
        <h1>Khuyến mãi</h1>
        <span className="spacer" />
        <input className="in" type="search" placeholder="Tìm tên khuyến mãi" value={q}
          onChange={e => setQ(e.target.value)} style={{ width: 260, height: 36 }} />
        <button className="btn btn-primary btn-sm" onClick={openAdd}>+ Tạo khuyến mãi</button>
      </div>

      {/* Nút lọc theo trạng thái */}
      <div className="tabs">
        {FILTERS.map(([key, label]) => (
          <button key={key} className={'tab' + (filter === key ? ' on' : '')} onClick={() => setFilter(key)}>
            {label}
            <span className="muted xs">{key === 'all' ? found.length : found.filter(p => stateOf(p) === key).length}</span>
          </button>
        ))}
      </div>

      {/* Form thêm / sửa */}
      {form && (
        <section className="card card-pad col" style={{ gap: 12 }}>
          <h3>{editId ? 'Sửa khuyến mãi' : 'Tạo khuyến mãi'}</h3>
          <div className="grid-form">
            <div><label className="lbl">Tên chương trình *</label><input className="in" value={form.name} onChange={set('name')} /></div>
            <div><label className="lbl">Giảm (%) *</label><input className="in" type="number" min="1" max="100" value={form.discount} onChange={set('discount')} /></div>
            <div><label className="lbl">Số kg tối thiểu</label><input className="in" type="number" min="0" placeholder="VD: 5 (để trống = không yêu cầu)" value={form.kg} onChange={set('kg')} /></div>
            <div><label className="lbl">Ngày bắt đầu *</label><input className="in" type="date" value={form.startDate} onChange={set('startDate')} /></div>
            <div><label className="lbl">Ngày kết thúc *</label><input className="in" type="date" value={form.endDate} onChange={set('endDate')} /></div>
            <label className="row small" style={{ alignSelf: 'end', height: 40 }}>
              <input type="checkbox" checked={form.active} style={{ width: 18, height: 18 }}
                onChange={e => setForm({ ...form, active: e.target.checked })} />
              Cho chạy ngay
            </label>
          </div>
          {error && <p className="err" role="alert">{error}</p>}
          <div className="row">
            <button className="btn btn-primary" onClick={save}>Lưu</button>
            <button className="btn" onClick={() => setForm(null)}>Hủy</button>
          </div>
        </section>
      )}

      {/* Lưới thẻ khuyến mãi */}
      {loading ? <div className="empty">Đang tải…</div> : shown.length === 0 ? <div className="empty">Không có chương trình nào khớp.</div> : (
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {shown.map(p => {
            const s = STATE[stateOf(p)];
            return (
              <article key={p.id} className="card" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                <div className="col" style={{ gap: 6, padding: 16, background: s.bg, color: s.ink }}>
                  <span className="small b">{s.label}</span>
                  <strong style={{ fontSize: 30, lineHeight: 1, fontWeight: 600 }}>−{p.discount}%</strong>
                  <span className="small">{p.name}</span>
                </div>
                <div className="col small" style={{ padding: '14px 16px', flex: 1 }}>
                  <span className="muted">{date(p.startDate)} – {date(p.endDate)}</span>
                  <span className="ink2">{p.kg ? 'Đơn từ ' + p.kg + ' kg' : 'Không yêu cầu số kg tối thiểu'}</span>
                  <div className="row" style={{ marginTop: 'auto' }}>
                    <button className="btn btn-sm" style={{ flex: 1 }} onClick={() => openEdit(p)}>Sửa</button>
                    {stateOf(p) !== 'exp' && (
                      <button className="btn btn-sm" style={{ flex: 1 }} onClick={() => toggle(p)}>{p.active ? 'Tạm dừng' : 'Chạy lại'}</button>
                    )}
                    <button className="btn btn-sm btn-quiet" style={{ color: 'var(--bad-ink)' }} onClick={() => remove(p)}>Xóa</button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
