import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { date } from '../../utils/format';
import Icon from '../../components/common/Icon';
import { PageHeader, Tabs, SearchBox, Modal, Loading, Empty, ErrorBox, useToast } from '../../components/common/ui';
import './KhuyenMai.css';

const TODAY = new Date().toLocaleDateString('sv-SE'); // "2026-11-13" theo giờ máy
const EMPTY = { name: '', discount: '10', kg: '', startDate: TODAY, endDate: '', active: true };

// Trạng thái 1 chương trình: tạm ngưng / hết hạn / sắp chạy / đang chạy
function stateOf(p) {
  if (!p.active) return 'off';
  if (p.endDate < TODAY) return 'exp';
  if (p.startDate > TODAY) return 'soon';
  return 'run';
}
const STATE_LABEL = { run: 'Đang chạy', soon: 'Sắp chạy', off: 'Tạm ngưng', exp: 'Hết hạn' };
const FILTERS = [['all', 'Tất cả'], ['run', 'Đang chạy'], ['off', 'Tạm ngưng'], ['exp', 'Hết hạn']];

export default function KhuyenMai() {
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null);     // null = đóng hộp thoại
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState('');
  const [toast, showToast] = useToast();

  function load() {
    api.get('/api/promotions')
      .then(setPromos)
      .catch(e => showToast(e.message, true))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  // Lọc theo ô tìm và tab trạng thái
  const found = promos.filter(p => p.name.toLowerCase().includes(q.trim().toLowerCase()));
  const shown = found.filter(p => filter === 'all' || stateOf(p) === filter);
  const tabs = FILTERS.map(([key, label]) => ({ key, label, count: key === 'all' ? found.length : found.filter(p => stateOf(p) === key).length }));

  function open(p) {
    setEditId(p ? p.id : null);
    setForm(p ? { name: p.name, discount: String(p.discount), kg: p.kg ? String(p.kg) : '', startDate: p.startDate, endDate: p.endDate, active: p.active } : EMPTY);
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
      showToast(editId ? 'Đã lưu' : 'Đã thêm khuyến mãi');
      setForm(null);
      load();
    } catch (e) { setError(e.message); }
  }

  async function toggle(p) {
    try { await api.put('/api/promotions/' + p.id + '/toggle-active'); load(); }
    catch (e) { showToast(e.message, true); }
  }

  async function remove(p) {
    if (!window.confirm('Xóa khuyến mãi "' + p.name + '"?')) return;
    try { await api.del('/api/promotions/' + p.id); showToast('Đã xóa'); load(); }
    catch (e) { showToast(e.message, true); }
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div className="page">
      <PageHeader title="Khuyến mãi" sub="Chương trình giảm giá theo % cho đơn giặt.">
        <button className="btn btn-primary" onClick={() => open(null)}><Icon name="plus" />Thêm khuyến mãi</button>
      </PageHeader>

      <div className="toolbar">
        <Tabs items={tabs} value={filter} onChange={setFilter} />
        <span className="spacer" />
        <SearchBox value={q} onChange={setQ} placeholder="Tìm tên khuyến mãi" />
      </div>

      {/* Lưới thẻ khuyến mãi */}
      {loading ? <Loading /> : shown.length === 0 ? <Empty text="Không có chương trình nào khớp." /> : (
        <section className="km-grid">
          {shown.map(p => {
            const st = stateOf(p);
            return (
              <article key={p.id} className="card km-card">
                <div className={'km-head km-' + st}>
                  <span className="small b">{STATE_LABEL[st]}</span>
                  <strong className="km-fig">−{p.discount}%</strong>
                  <span className="small">{p.name}</span>
                </div>
                <div className="col small km-body">
                  <span className="muted">{date(p.startDate)} – {date(p.endDate)}</span>
                  <span className="ink2">{p.kg ? 'Đơn từ ' + p.kg + ' kg' : 'Không yêu cầu số kg tối thiểu'}</span>
                  <div className="row km-actions">
                    <button className="btn btn-sm" onClick={() => open(p)}>Sửa</button>
                    {st !== 'exp' && <button className="btn btn-sm" onClick={() => toggle(p)}>{p.active ? 'Tạm ngưng' : 'Chạy lại'}</button>}
                    <button className="btn btn-sm btn-danger" onClick={() => remove(p)}>Xóa</button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Hộp thoại thêm / sửa */}
      {form && (
        <Modal title={editId ? 'Sửa khuyến mãi' : 'Thêm khuyến mãi'} onClose={() => setForm(null)}
          footer={<><button className="btn" onClick={() => setForm(null)}>Hủy</button><button className="btn btn-primary" onClick={save}>Lưu</button></>}>
          <div><label className="lbl">Tên chương trình *</label><input className="in" value={form.name} onChange={set('name')} /></div>
          <div className="grid-form">
            <div><label className="lbl">Giảm (%) *</label><input className="in" type="number" min="1" max="100" value={form.discount} onChange={set('discount')} /></div>
            <div><label className="lbl">Số kg tối thiểu</label><input className="in" type="number" min="0" placeholder="Để trống = không yêu cầu" value={form.kg} onChange={set('kg')} /></div>
            <div><label className="lbl">Ngày bắt đầu *</label><input className="in" type="date" value={form.startDate} onChange={set('startDate')} /></div>
            <div><label className="lbl">Ngày kết thúc *</label><input className="in" type="date" value={form.endDate} onChange={set('endDate')} /></div>
          </div>
          <label className="row small check">
            <input type="checkbox" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} />
            Cho chạy ngay
          </label>
          <ErrorBox text={error} />
        </Modal>
      )}

      {toast}
    </div>
  );
}
