import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { readPhoto } from '../../utils/image';
import { vnd } from '../../utils/format';
import Icon from '../../components/common/Icon';
import { PageHeader, SearchBox, Modal, Loading, Empty, ErrorBox, useToast } from '../../components/common/ui';
import './DichVu.css';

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
  const [toast, showToast] = useToast();

  // Tải dịch vụ (cả cái đang tắt) và danh mục
  function load() {
    Promise.all([api.get('/api/services?all=true'), api.get('/api/service-categories')])
      .then(([svcs, cats]) => { setServices(svcs); setCategories(cats); })
      .catch(e => showToast(e.message, true))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  // Lọc theo danh mục và tên
  const keyword = q.trim().toLowerCase();
  const shown = services.filter(s =>
    (catId === 'ALL' || s.categoryId === catId) && s.name.toLowerCase().includes(keyword));
  const countOf = (id) => services.filter(s => s.categoryId === id).length;
  const cats = [{ id: 'ALL', name: 'Tất cả', n: services.length }, ...categories.map(c => ({ ...c, n: countOf(c.id) }))];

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
  // Chọn ảnh từ máy: thu nhỏ rồi lưu dạng dataURL ngay trong dịch vụ
  async function pickPhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try { setForm(f => ({ ...f, imageUrl: '' })); const url = await readPhoto(file, 480); setForm(f => ({ ...f, imageUrl: url })); }
    catch { setError('Không đọc được ảnh này, chọn ảnh khác.'); }
  }

  async function save() {
    if (!form.name.trim()) return setError('Chưa nhập tên dịch vụ.');
    if (!(Number(form.price) > 0)) return setError('Giá phải lớn hơn 0.');
    const body = { ...form, name: form.name.trim(), price: Number(form.price), categoryId: Number(form.categoryId) };
    try {
      if (editId) await api.put('/api/services/' + editId, body);
      else await api.post('/api/services', body);
      showToast(editId ? 'Đã lưu' : 'Đã thêm ' + body.name);
      setForm(null);
      load();
    } catch (e) { setError(e.message); }
  }

  async function toggle(s) {
    const question = s.isActive ? 'Tạm ngưng "' + s.name + '"? Dịch vụ sẽ ẩn khỏi app khách và quầy.' : 'Dùng lại "' + s.name + '"?';
    if (!window.confirm(question)) return;
    try { await api.put('/api/services/' + s.id + '/toggle-active'); load(); }
    catch (e) { showToast(e.message, true); }
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div className="page">
      <PageHeader title="Dịch vụ">
        <SearchBox value={q} onChange={setQ} placeholder="Tìm dịch vụ, VD vest" />
        <button className="btn btn-primary" onClick={openAdd}><Icon name="plus" />Thêm dịch vụ</button>
      </PageHeader>

      <div className="dv-layout">
        {/* Danh mục bên trái */}
        <nav className="col dv-cats" aria-label="Danh mục dịch vụ">
          {cats.map(c => (
            <button key={c.id} className={'tab' + (catId === c.id ? ' on' : '')} title={c.name} onClick={() => setCatId(c.id)}>
              <span>{c.name}</span><span className="tab-count">{c.n}</span>
            </button>
          ))}
          <button className="btn btn-quiet btn-sm dv-manage" onClick={() => setShowCats(true)}>Quản lý danh mục</button>
        </nav>

        {/* Bảng dịch vụ */}
        <section className="col dv-main">
          <div className="card tbl-wrap">
            {loading ? <Loading /> : shown.length === 0 ? <Empty text="Không có dịch vụ nào khớp." /> : (
              <table className="tbl">
                <thead><tr><th></th><th>Dịch vụ</th><th>Danh mục</th><th className="num">Đơn giá</th><th>Trạng thái</th><th></th></tr></thead>
                <tbody>
                  {shown.map(s => (
                    <tr key={s.id} className={s.isActive ? undefined : 'dv-off'}>
                      <td className="dv-img">{s.imageUrl && <img src={s.imageUrl} alt="" />}</td>
                      <td className="dv-name"><strong>{s.name}</strong><span className="xs muted dv-desc">{s.description}</span></td>
                      <td className="ink2 small">{s.categoryName}</td>
                      <td className="num dv-nowrap"><strong>{vnd(s.price)}</strong><span className="xs muted">/{UNITS[s.unit] || s.unit}</span></td>
                      <td><span className={'chip ' + (s.isActive ? 'chip-ok' : 'chip-gray')}>{s.isActive ? 'Đang dùng' : 'Tạm ngưng'}</span></td>
                      <td className="num dv-nowrap">
                        <button className="btn btn-sm" onClick={() => openEdit(s)}>Sửa</button>{' '}
                        <button className="btn btn-sm" onClick={() => toggle(s)}>{s.isActive ? 'Tạm ngưng' : 'Dùng lại'}</button>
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
        <Modal title={editId ? 'Sửa dịch vụ' : 'Thêm dịch vụ'} onClose={() => setForm(null)}
          footer={<><button className="btn" onClick={() => setForm(null)}>Hủy</button><button className="btn btn-primary" onClick={save}>Lưu</button></>}>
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
          {/* Ảnh: chọn từ máy (thu nhỏ còn 480px để danh sách dịch vụ tải nhanh) hoặc dán link */}
          <div>
            <label className="lbl">Ảnh</label>
            <div className="row dv-photo">
              {form.imageUrl ? <img src={form.imageUrl} alt="" /> : <span className="dv-photo-empty"><Icon name="camera" size={20} /></span>}
              <div className="col dv-photo-side">
                <div className="row" style={{ gap: 8 }}>
                  <label className="btn btn-sm">
                    <Icon name="camera" size={14} />Chọn ảnh từ máy
                    <input type="file" accept="image/*" hidden onChange={pickPhoto} />
                  </label>
                  {form.imageUrl && <button type="button" className="btn btn-sm btn-quiet" onClick={() => setForm({ ...form, imageUrl: '' })}>Bỏ ảnh</button>}
                </div>
                <input className="in" aria-label="Link ảnh" placeholder="Hoặc dán link ảnh https://…"
                  value={form.imageUrl.startsWith('data:') ? '' : form.imageUrl} onChange={set('imageUrl')} />
              </div>
            </div>
          </div>
          <label className="row small check">
            <input type="checkbox" checked={form.isActive} onChange={e => setForm({ ...form, isActive: e.target.checked })} />
            Đang dùng
          </label>
          <ErrorBox text={error} />
        </Modal>
      )}

      {showCats && <CategoryModal categories={categories} countOf={countOf}
        onClose={() => setShowCats(false)} onChanged={load} showToast={showToast} />}

      {toast}
    </div>
  );
}

// Hộp thoại quản lý danh mục: sửa tên, xóa, thêm mới
function CategoryModal({ categories, countOf, onClose, onChanged, showToast }) {
  const [names, setNames] = useState(() => Object.fromEntries(categories.map(c => [c.id, c.name])));
  const [newName, setNewName] = useState('');

  async function rename(c) {
    const name = names[c.id].trim();
    if (!name || name === c.name) return;
    try { await api.put('/api/service-categories/' + c.id, { name }); showToast('Đã đổi tên'); onChanged(); }
    catch (e) { showToast(e.message, true); }
  }

  async function remove(c) {
    if (countOf(c.id) > 0) return showToast('Danh mục còn dịch vụ, hãy chuyển dịch vụ sang danh mục khác trước.', true);
    if (!window.confirm('Xóa danh mục "' + c.name + '"?')) return;
    try { await api.del('/api/service-categories/' + c.id); showToast('Đã xóa'); onChanged(); }
    catch (e) { showToast(e.message, true); }
  }

  async function add() {
    if (!newName.trim()) return;
    try {
      const created = await api.post('/api/service-categories', { name: newName.trim() });
      setNames({ ...names, [created.id]: created.name });
      setNewName('');
      onChanged();
    } catch (e) { showToast(e.message, true); }
  }

  return (
    <Modal title="Danh mục dịch vụ" onClose={onClose} footer={<button className="btn" onClick={onClose}>Đóng</button>}>
      {categories.map(c => (
        <div key={c.id} className="row">
          <input className="in" aria-label="Tên danh mục" value={names[c.id] ?? c.name} onChange={e => setNames({ ...names, [c.id]: e.target.value })} />
          <span className="muted xs dv-count">{countOf(c.id)} DV</span>
          <button className="btn btn-sm" onClick={() => rename(c)}>Lưu</button>
          <button className="btn btn-sm btn-danger" onClick={() => remove(c)}>Xóa</button>
        </div>
      ))}
      <div className="row dv-new-cat">
        <input className="in" placeholder="Tên danh mục mới" value={newName} onChange={e => setNewName(e.target.value)} />
        <button className="btn btn-primary btn-sm" onClick={add}><Icon name="plus" />Thêm</button>
      </div>
    </Modal>
  );
}
