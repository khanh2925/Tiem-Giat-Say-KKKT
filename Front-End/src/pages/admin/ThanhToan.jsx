import { useEffect, useState } from 'react';
import { api } from '../../services/api';

const EMPTY = { name: '', description: '', isActive: true };

// Màn quản lý phương thức thanh toán: bảng bên trái, form thêm/sửa bên phải
export default function ThanhToan() {
  const [methods, setMethods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Tải danh sách phương thức
  function load() {
    api.get('/api/payment-methods')
      .then(setMethods)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  function flash(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  }

  function startEdit(m) {
    setEditId(m.id);
    setForm({ name: m.name, description: m.description || '', isActive: !!m.isActive });
    setError('');
  }

  function cancelEdit() {
    setEditId(null);
    setForm(EMPTY);
    setError('');
  }

  // Lưu: có editId thì sửa (PUT), không thì thêm mới (POST)
  async function save() {
    if (!form.name.trim()) { setError('Chưa nhập tên phương thức.'); return; }
    const body = { ...form, name: form.name.trim() };
    try {
      if (editId) await api.put('/api/payment-methods/' + editId, body);
      else await api.post('/api/payment-methods', body);
      flash(editId ? 'Đã lưu thay đổi' : 'Đã thêm ' + body.name);
      cancelEdit();
      load();
    } catch (e) { setError(e.message); }
  }

  // Bật / tắt: gửi lại đủ trường, chỉ đổi isActive
  async function toggle(m) {
    try {
      await api.put('/api/payment-methods/' + m.id, { name: m.name, description: m.description, isActive: !m.isActive });
      flash((m.isActive ? 'Đã tạm ngưng ' : 'Đã bật lại ') + m.name);
      load();
    } catch (e) { flash(e.message); }
  }

  async function remove(m) {
    if (!window.confirm('Xóa phương thức "' + m.name + '"?')) return;
    try {
      await api.del('/api/payment-methods/' + m.id);
      if (editId === m.id) cancelEdit();
      flash('Đã xóa ' + m.name);
      load();
    } catch {
      flash('Không xóa được vì đã có thanh toán dùng phương thức này. Hãy tạm ngưng.');
    }
  }

  return (
    <div className="page">
      <div className="page-head"><h1>Phương thức thanh toán</h1></div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        {/* Bảng danh sách */}
        <section className="card tbl-wrap" style={{ flex: '3 1 520px', minWidth: 0 }}>
          {loading ? <div className="empty">Đang tải…</div> : methods.length === 0 ? <div className="empty">Chưa có phương thức nào.</div> : (
            <table className="tbl">
              <thead><tr><th>Tên</th><th>Mô tả</th><th>Trạng thái</th><th></th></tr></thead>
              <tbody>
                {methods.map(m => (
                  <tr key={m.id} style={editId === m.id ? { background: 'var(--accent-soft)' } : undefined}>
                    <td className="b">{m.name}</td>
                    <td className="ink2">{m.description}</td>
                    <td><span className={'chip ' + (m.isActive ? 'chip-ok' : 'chip-gray')}>{m.isActive ? 'Đang dùng' : 'Tạm ngưng'}</span></td>
                    <td>
                      <div className="row" style={{ justifyContent: 'flex-end' }}>
                        <button className="btn btn-sm" onClick={() => startEdit(m)}>Sửa</button>
                        <button className="btn btn-sm" style={{ color: 'var(--accent)', minWidth: 92 }} onClick={() => toggle(m)}>
                          {m.isActive ? 'Tạm ngưng' : 'Bật lại'}
                        </button>
                        <button className="btn btn-sm btn-quiet" style={{ color: 'var(--bad-ink)' }} onClick={() => remove(m)}>Xóa</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* Form thêm / sửa */}
        <section className="card card-pad col" style={{ flex: '2 1 300px', gap: 14 }}>
          <h3>{editId ? 'Sửa phương thức' : 'Thêm phương thức'}</h3>
          <div>
            <label className="lbl" htmlFor="pmName">Tên phương thức</label>
            <input id="pmName" className="in" value={form.name} placeholder="VD: Ví điện tử"
              onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="lbl" htmlFor="pmDesc">Mô tả</label>
            <textarea id="pmDesc" className="in" rows={3} value={form.description} placeholder="Hướng dẫn ngắn cho nhân viên"
              onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>
          <label className="row small">
            <input type="checkbox" checked={form.isActive} style={{ width: 18, height: 18, accentColor: 'var(--accent)' }}
              onChange={e => setForm({ ...form, isActive: e.target.checked })} />
            Đang dùng
          </label>
          {error && <p className="err" role="alert">{error}</p>}
          <div className="row">
            <button className="btn btn-primary" style={{ flex: 1 }} onClick={save}>Lưu</button>
            {editId && <button className="btn" onClick={cancelEdit}>Hủy sửa</button>}
          </div>
        </section>
      </div>

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
