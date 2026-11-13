import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { vnd } from '../../utils/format';

const UNITS = { KG: 'kg', ITEM: 'cái' };
const EMPTY = { name: '', categoryId: '', price: '', unit: 'KG', description: '', imageUrl: '', isActive: true };

// Bảng giá dịch vụ: lọc theo danh mục bên trái, bảng bên phải, form thêm/sửa trong hộp thoại
export default function DichVu() {
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [catId, setCatId] = useState('ALL');
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null);       // null = đóng hộp thoại
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState('');
  const [showCats, setShowCats] = useState(false);
  const [toast, setToast] = useState('');

  // Tải dịch vụ (cả cái đang tắt) và danh mục
  function load() {
    Promise.all([api.get('/api/services?all=true'), api.get('/api/service-categories')])
      .then(([svcs, cats]) => { setServices(svcs); setCategories(cats); })
      .catch(e => flash(e.message))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  function flash(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  }

  // Lọc theo danh mục và tên
  const keyword = q.trim().toLowerCase();
  const shown = services.filter(s =>
    (catId === 'ALL' || s.categoryId === catId) && s.name.toLowerCase().includes(keyword));
  const countOf = (id) => services.filter(s => s.categoryId === id).length;
  const title = catId === 'ALL' ? 'Tất cả dịch vụ' : categories.find(c => c.id === catId)?.name;

  function openAdd() {
    setEditId(null);
    setForm({ ...EMPTY, categoryId: catId === 'ALL' ? (categories[0]?.id ?? '') : catId });
    setError('');
  }
  function openEdit(s) {
    setEditId(s.id);
    setForm({ name: s.name, categoryId: s.categoryId, price: String(s.price), unit: s.unit || 'KG',
      description: s.description || '', imageUrl: s.imageUrl || '', isActive: !!s.isActive });
    setError('');
  }

  // Lưu: PUT phải gửi đủ trường vì backend ghi đè hết
  async function save() {
    if (!form.name.trim()) return setError('Chưa nhập tên dịch vụ.');
    if (!(Number(form.price) > 0)) return setError('Giá phải lớn hơn 0.');
    const body = { ...form, name: form.name.trim(), price: Number(form.price), categoryId: Number(form.categoryId) };
    try {
      if (editId) await api.put('/api/services/' + editId, body);
      else await api.post('/api/services', body);
      flash(editId ? 'Đã lưu thay đổi' : 'Đã thêm ' + body.name);
      setForm(null);
      load();
    } catch (e) { setError(e.message); }
  }

  async function toggle(s) {
    const question = s.isActive ? 'Tạm ngưng bán "' + s.name + '"? Dịch vụ sẽ ẩn khỏi app khách và quầy.' : 'Bán lại "' + s.name + '"?';
    if (!window.confirm(question)) return;
    try { await api.put('/api/services/' + s.id + '/toggle-active'); load(); }
    catch (e) { flash(e.message); }
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Bảng giá dịch vụ</h1>
          <p className="ink2 small" style={{ marginTop: 4 }}>
            {services.length} dịch vụ trong {categories.length} nhóm. Đơn cũ giữ giá lúc tạo.
          </p>
        </div>
        <span className="spacer" />
        <input className="in" type="search" placeholder="Tìm dịch vụ, VD vest" value={q}
          onChange={e => setQ(e.target.value)} style={{ width: 260 }} />
        <button className="btn btn-primary" onClick={openAdd}>+ Thêm dịch vụ</button>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 32, alignItems: 'flex-start' }}>
        {/* Danh mục bên trái */}
        <nav className="col" style={{ flex: '0 0 220px', gap: 2 }} aria-label="Danh mục dịch vụ">
          {[{ id: 'ALL', name: 'Tất cả', n: services.length }, ...categories.map(c => ({ ...c, n: countOf(c.id) }))].map(c => (
            <button key={c.id} className={'tab' + (catId === c.id ? ' on' : '')}
              style={{ justifyContent: 'space-between', borderRadius: 8 }} onClick={() => setCatId(c.id)}>
              <span>{c.name}</span><span className="muted xs">{c.n}</span>
            </button>
          ))}
          <button className="btn btn-quiet btn-sm" style={{ alignSelf: 'flex-start', marginTop: 8 }} onClick={() => setShowCats(true)}>
            Quản lý danh mục
          </button>
        </nav>

        {/* Bảng dịch vụ */}
        <section className="col" style={{ flex: '1 1 520px', minWidth: 0 }}>
          <div className="row" style={{ alignItems: 'baseline' }}>
            <h2>{title}</h2><span className="ink2 small">{shown.length} dịch vụ</span>
          </div>
          <div className="card tbl-wrap">
            {loading ? <div className="empty">Đang tải…</div> : shown.length === 0 ? <div className="empty">Không có dịch vụ nào khớp.</div> : (
              <table className="tbl">
                <thead><tr><th></th><th>Dịch vụ</th><th>Danh mục</th><th>Mô tả</th><th className="num">Đơn giá</th><th>Đơn vị</th><th>Trạng thái</th><th></th></tr></thead>
                <tbody>
                  {shown.map(s => (
                    <tr key={s.id} style={s.isActive ? undefined : { opacity: 0.6 }}>
                      <td style={{ paddingRight: 0 }}>
                        {s.imageUrl && <img src={s.imageUrl} alt="" style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 10, display: 'block' }} />}
                      </td>
                      <td className="b">{s.name}</td>
                      <td className="ink2 small">{s.categoryName}</td>
                      <td className="ink2 small" style={{ minWidth: 180 }}>{s.description}</td>
                      <td className="num b" style={{ whiteSpace: 'nowrap' }}>{vnd(s.price)}</td>
                      <td className="ink2 small">{UNITS[s.unit] || s.unit}</td>
                      <td><span className={'chip ' + (s.isActive ? 'chip-ok' : 'chip-gray')}>{s.isActive ? 'Đang bán' : 'Tạm ngưng'}</span></td>
                      <td style={{ whiteSpace: 'nowrap', textAlign: 'right' }}>
                        <button className="btn btn-quiet btn-sm" onClick={() => openEdit(s)}>Sửa</button>
                        <button className="btn btn-quiet btn-sm" onClick={() => toggle(s)}>{s.isActive ? 'Tạm ngưng' : 'Bán lại'}</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>

      {/* Hộp thoại thêm / sửa dịch vụ */}
      {form && (
        <div className="modal-back" onClick={() => setForm(null)}>
          <div className="modal" role="dialog" aria-label="Dịch vụ" onClick={e => e.stopPropagation()}>
            <h2>{editId ? 'Sửa dịch vụ' : 'Thêm dịch vụ'}</h2>
            <div><label className="lbl">Tên dịch vụ *</label><input className="in" value={form.name} onChange={set('name')} placeholder="VD Giặt ủi áo sơ mi" /></div>
            <div className="grid-form">
              <div>
                <label className="lbl">Danh mục *</label>
                <select className="in" value={form.categoryId} onChange={set('categoryId')}>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div><label className="lbl">Giá (đồng) *</label><input className="in" type="number" min="0" value={form.price} onChange={set('price')} placeholder="30000" /></div>
              <div>
                <label className="lbl">Đơn vị</label>
                <select className="in" value={form.unit} onChange={set('unit')}>
                  <option value="KG">kg</option>
                  <option value="ITEM">cái (theo món)</option>
                </select>
              </div>
            </div>
            <div><label className="lbl">Mô tả</label><textarea className="in" rows={2} value={form.description} onChange={set('description')} /></div>
            <div><label className="lbl">Link ảnh</label><input className="in" value={form.imageUrl} onChange={set('imageUrl')} placeholder="https://…" /></div>
            <label className="row small">
              <input type="checkbox" checked={form.isActive} style={{ width: 18, height: 18 }}
                onChange={e => setForm({ ...form, isActive: e.target.checked })} />
              Đang bán
            </label>
            {error && <p className="err" role="alert">{error}</p>}
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button className="btn" onClick={() => setForm(null)}>Hủy</button>
              <button className="btn btn-primary" onClick={save}>Lưu</button>
            </div>
          </div>
        </div>
      )}

      {showCats && <CategoryModal categories={categories} countOf={countOf}
        onClose={() => setShowCats(false)} onChanged={load} flash={flash} />}

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

// Hộp thoại quản lý danh mục: sửa tên, xóa, thêm mới
function CategoryModal({ categories, countOf, onClose, onChanged, flash }) {
  const [names, setNames] = useState(() => Object.fromEntries(categories.map(c => [c.id, c.name])));
  const [newName, setNewName] = useState('');

  async function rename(c) {
    const name = names[c.id].trim();
    if (!name || name === c.name) return;
    try { await api.put('/api/service-categories/' + c.id, { name }); flash('Đã đổi tên'); onChanged(); }
    catch (e) { flash(e.message); }
  }

  async function remove(c) {
    if (countOf(c.id) > 0) { flash('Danh mục còn dịch vụ, hãy chuyển dịch vụ sang danh mục khác trước.'); return; }
    if (!window.confirm('Xóa danh mục "' + c.name + '"?')) return;
    try { await api.del('/api/service-categories/' + c.id); flash('Đã xóa'); onChanged(); }
    catch (e) { flash(e.message); }
  }

  async function add() {
    if (!newName.trim()) return;
    try {
      const created = await api.post('/api/service-categories', { name: newName.trim() });
      setNames({ ...names, [created.id]: created.name });
      setNewName('');
      onChanged();
    } catch (e) { flash(e.message); }
  }

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" role="dialog" aria-label="Danh mục" onClick={e => e.stopPropagation()}>
        <h2>Danh mục dịch vụ</h2>
        {categories.map(c => (
          <div key={c.id} className="row">
            <input className="in" value={names[c.id] ?? c.name} onChange={e => setNames({ ...names, [c.id]: e.target.value })} />
            <span className="muted xs" style={{ minWidth: 48 }}>{countOf(c.id)} DV</span>
            <button className="btn btn-sm" onClick={() => rename(c)}>Lưu</button>
            <button className="btn btn-sm btn-quiet" style={{ color: 'var(--bad-ink)' }} onClick={() => remove(c)}>Xóa</button>
          </div>
        ))}
        <div className="row" style={{ borderTop: '1px solid var(--rule)', paddingTop: 14 }}>
          <input className="in" placeholder="Tên danh mục mới" value={newName} onChange={e => setNewName(e.target.value)} />
          <button className="btn btn-primary btn-sm" onClick={add}>Thêm</button>
        </div>
        <div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn" onClick={onClose}>Đóng</button></div>
      </div>
    </div>
  );
}
