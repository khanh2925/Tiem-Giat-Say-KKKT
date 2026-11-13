import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import Icon from '../../components/common/Icon';
import { PageHeader, Modal, Loading, Empty, ErrorBox, useToast } from '../../components/common/ui';
import './ThanhToan.css';

const EMPTY = { name: '', description: '', isActive: true };

// Màn quản lý phương thức thanh toán: bảng danh sách, thêm/sửa trong hộp thoại
export default function ThanhToan() {
  const [methods, setMethods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState('');
  const [form, setForm] = useState(null);       // null = đóng hộp thoại
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState('');
  const [toast, showToast] = useToast();

  // Tải danh sách phương thức
  function load() {
    api.get('/api/payment-methods')
      .then(setMethods)
      .catch(e => setLoadErr(e.message))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  function open(m) {
    setEditId(m ? m.id : null);
    setForm(m ? { name: m.name, description: m.description || '', isActive: !!m.isActive } : EMPTY);
    setError('');
  }

  // Lưu: có editId thì sửa (PUT), không thì thêm mới (POST)
  async function save() {
    if (!form.name.trim()) return setError('Chưa nhập tên phương thức.');
    const body = { ...form, name: form.name.trim() };
    try {
      if (editId) await api.put('/api/payment-methods/' + editId, body);
      else await api.post('/api/payment-methods', body);
      showToast(editId ? 'Đã lưu' : 'Đã thêm ' + body.name);
      setForm(null);
      load();
    } catch (e) { setError(e.message); }
  }

  // Bật / tắt: gửi lại đủ trường, chỉ đổi isActive
  async function toggle(m) {
    try {
      await api.put('/api/payment-methods/' + m.id, { name: m.name, description: m.description, isActive: !m.isActive });
      showToast((m.isActive ? 'Đã tạm ngưng ' : 'Đã dùng lại ') + m.name);
      load();
    } catch (e) { showToast(e.message, true); }
  }

  async function remove(m) {
    if (!window.confirm('Xóa phương thức "' + m.name + '"?')) return;
    try {
      await api.del('/api/payment-methods/' + m.id);
      showToast('Đã xóa ' + m.name);
      load();
    } catch {
      showToast('Không xóa được vì đã có thanh toán dùng phương thức này. Hãy tạm ngưng.', true);
    }
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div className="page">
      <PageHeader title="Thanh toán" sub="Các cách khách trả tiền ở quầy và khi giao đồ.">
        <button className="btn btn-primary" onClick={() => open(null)}><Icon name="plus" />Thêm phương thức</button>
      </PageHeader>

      <ErrorBox text={loadErr} />
      <section className="card tbl-wrap">
        {loading ? <Loading /> : methods.length === 0 ? <Empty text="Chưa có phương thức nào." /> : (
          <table className="tbl">
            <thead><tr><th>Tên</th><th>Mô tả</th><th>Trạng thái</th><th></th></tr></thead>
            <tbody>
              {methods.map(m => (
                <tr key={m.id}>
                  <td className="b">{m.name}</td>
                  <td className="ink2">{m.description}</td>
                  <td><span className={'chip ' + (m.isActive ? 'chip-ok' : 'chip-gray')}>{m.isActive ? 'Đang dùng' : 'Tạm ngưng'}</span></td>
                  <td>
                    <div className="row tt-actions">
                      <button className="btn btn-sm" onClick={() => open(m)}>Sửa</button>
                      <button className="btn btn-sm" onClick={() => toggle(m)}>{m.isActive ? 'Tạm ngưng' : 'Dùng lại'}</button>
                      <button className="btn btn-sm btn-danger" onClick={() => remove(m)}>Xóa</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* Hộp thoại thêm / sửa */}
      {form && (
        <Modal title={editId ? 'Sửa phương thức' : 'Thêm phương thức'} onClose={() => setForm(null)}
          footer={<><button className="btn" onClick={() => setForm(null)}>Hủy</button><button className="btn btn-primary" onClick={save}>Lưu</button></>}>
          <div>
            <label className="lbl" htmlFor="pmName">Tên phương thức *</label>
            <input id="pmName" className="in" value={form.name} placeholder="VD: Ví điện tử" onChange={set('name')} />
          </div>
          <div>
            <label className="lbl" htmlFor="pmDesc">Mô tả</label>
            <textarea id="pmDesc" className="in" rows={3} value={form.description} placeholder="Hướng dẫn ngắn cho nhân viên" onChange={set('description')} />
          </div>
          <label className="row small check">
            <input type="checkbox" checked={form.isActive} onChange={e => setForm({ ...form, isActive: e.target.checked })} />
            Đang dùng
          </label>
          <ErrorBox text={error} />
        </Modal>
      )}

      {toast}
    </div>
  );
}
