import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../../services/api';
import Icon from '../../components/common/Icon';
import { SearchBox, Loading, Empty, ErrorBox, useToast } from '../../components/common/ui';
import { orderCode, vnd } from '../../utils/format';
import './NhanVienMobile.css';
import { readPhoto } from '../../utils/image';
import { useBase } from '../../context/AuthContext';

// Nhãn tình trạng bấm nhanh, bấm vào sẽ ghép vào ô tình trạng
const CONDITION_TAGS = ['Bình thường', 'Ố bẩn', 'Rách / sờn', 'Phai màu', 'Mất nút'];


export default function NVKiemDo() {
  const base = useBase();   // '/admin' hoặc '/employee'
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [edits, setEdits] = useState({});           // số lượng / tình trạng đã sửa, theo detailId
  const [photo, setPhoto] = useState(null);         // ảnh vừa chụp, chưa lưu: { src, note }
  const [sheet, setSheet] = useState(false);        // bảng thêm dịch vụ phát sinh
  const [services, setServices] = useState([]);
  const [extra, setExtra] = useState({ serviceId: '', quantity: 1, search: '' });
  const [busy, setBusy] = useState(false);
  const [toast, showToast] = useToast();

  // Tải đơn + danh sách dịch vụ
  useEffect(() => {
    api.get(`/api/orders/${id}`).then(setOrder).catch((e) => setError(e.message));
    api.get('/api/services').then((list) => setServices(list.filter((s) => s.isActive))).catch(() => {});
  }, [id]);

  if (error) return <ErrorBox text={error} />;
  if (!order) return <Loading />;

  // Giá trị đang hiển thị của 1 món = bản đã sửa (nếu có) hoặc bản gốc
  const valueOf = (it) => ({ quantity: it.quantity, itemCondition: it.itemCondition || '', ...edits[it.detailId] });
  const setEdit = (it, patch) => setEdits({ ...edits, [it.detailId]: { ...valueOf(it), ...patch } });
  const step = (it, delta) => {
    const next = Math.round((Number(valueOf(it).quantity) + delta) * 10) / 10;
    if (next > 0) setEdit(it, { quantity: next });
  };
  const toggleTag = (it, tag) => {
    const parts = valueOf(it).itemCondition.split(', ').filter(Boolean);
    const next = parts.includes(tag) ? parts.filter((p) => p !== tag) : [...parts, tag];
    setEdit(it, { itemCondition: next.join(', ') });
  };

  const originalTotal = order.items.reduce((sum, it) => sum + it.subtotal, 0);
  const newTotal = order.items.reduce((sum, it) => sum + Number(valueOf(it).quantity || 0) * it.unitPrice, 0);
  const phone = order.customerPhone || order.receiverPhone;

  // Chọn ảnh từ máy ảnh -> xem trước, chờ nhập ghi chú
  async function onPickPhoto(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (file) setPhoto({ src: await readPhoto(file), note: '' });
  }

  // Lưu ảnh tiếp nhận lên đơn
  async function savePhoto() {
    setBusy(true);
    try {
      setOrder(await api.post(`/api/orders/${id}/images`, { imgUrl: photo.src, note: photo.note }));
      setPhoto(null);
      showToast('Đã lưu ảnh');
    } catch (e) {
      showToast(e.message.includes('too long') ? 'Máy chủ chưa nhận được ảnh này (chỉ lưu đường dẫn ảnh ngắn).' : e.message, true);
    }
    setBusy(false);
  }

  async function removePhoto(imageId) {
    try { setOrder(await api.del(`/api/orders/${id}/images/${imageId}`)); } catch (e) { showToast(e.message, true); }
  }

  // Thêm dịch vụ phát sinh (khách đã đồng ý qua điện thoại)
  async function addExtra() {
    if (!extra.serviceId) return showToast('Chọn 1 dịch vụ', true);
    setBusy(true);
    try {
      setOrder(await api.post(`/api/orders/${id}/details`, { serviceId: Number(extra.serviceId), quantity: Number(extra.quantity), itemCondition: '' }));
      setSheet(false);
      setExtra({ serviceId: '', quantity: 1, search: '' });
      showToast('Đã thêm dịch vụ');
    } catch (e) {
      showToast(e.message, true);
    }
    setBusy(false);
  }

  // Lưu các món đã sửa, rồi chuyển đơn sang Đang giặt
  async function finish() {
    setBusy(true);
    try {
      for (const [detailId, v] of Object.entries(edits)) {
        await api.put(`/api/orders/${id}/details/${detailId}`, { quantity: Number(v.quantity), itemCondition: v.itemCondition });
      }
      await api.put(`/api/orders/${id}/status?status=PROCESSING`);
      navigate(base + '/hom-nay', { state: { msg: `${orderCode(order.id)} đã chuyển sang Đang giặt` } });
    } catch (e) {
      showToast(e.message, true);
      setBusy(false);
    }
  }

  const keyword = extra.search.trim().toLowerCase();
  const shownServices = services.filter((s) => s.name.toLowerCase().includes(keyword)).slice(0, 30);

  return (
    <>
      {/* Đầu trang: khối xanh chung — về danh sách, mã đơn, khách, nút gọi */}
      <header className="m-panel">
        <div className="m-head">
          <button className="m-round" aria-label="Về danh sách" onClick={() => navigate(base + '/hom-nay')}><Icon name="back" size={20} /></button>
          <div className="m-head-text">
            <span className="sub">{order.customerName} · SĐT {phone}</span>
            <h1>Kiểm đồ <span className="mono">{orderCode(order.id)}</span></h1>
          </div>
          <a className="m-round" href={`tel:${phone}`} aria-label="Gọi khách"><Icon name="phone" size={18} /></a>
        </div>
      </header>

      <div className="m-list">
        {/* Từng món: đếm/cân thực tế + tình trạng */}
        {order.items.map((it) => {
          const v = valueOf(it);
          const isKg = it.unit === 'KG';
          const delta = isKg ? 0.1 : 1;
          return (
            <article key={it.detailId} className="m-card">
              <div className="row">
                <div className="m-card-title" style={{ flex: 1 }}>
                  <strong>{it.serviceName}</strong>
                  <span className="xs muted">Khách khai {it.quantity.toLocaleString('vi-VN')} {isKg ? 'kg' : 'món'} · {vnd(it.unitPrice)}/{isKg ? 'kg' : 'món'}</span>
                </div>
                <strong className="small">{vnd(Number(v.quantity || 0) * it.unitPrice)}</strong>
              </div>

              <span className="lbl">{isKg ? 'Cân thực tế' : 'Số lượng thực tế'}</span>
              <div className="row">
                <button className="btn m-step" aria-label="Giảm" onClick={() => step(it, -delta)}>−{isKg ? '0,1' : ''}</button>
                <label className="m-qty">
                  <input type="number" inputMode="decimal" step={delta} min="0" value={v.quantity} onChange={(e) => setEdit(it, { quantity: e.target.value })} />
                  <span className="small muted">{isKg ? 'kg' : 'món'}</span>
                </label>
                <button className="btn btn-primary m-step" aria-label="Tăng" onClick={() => step(it, delta)}>+{isKg ? '0,1' : ''}</button>
              </div>

              <span className="lbl">Tình trạng lúc nhận</span>
              <div className="m-pills">
                {CONDITION_TAGS.map((tag) => (
                  <button key={tag} className={'m-pill' + (v.itemCondition.split(', ').includes(tag) ? ' on' : '')} onClick={() => toggleTag(it, tag)}>{tag}</button>
                ))}
              </div>
              <input className="in m-in" value={v.itemCondition} onChange={(e) => setEdit(it, { itemCondition: e.target.value })} placeholder="Ghi thêm: vết ố ở tay áo…" />
            </article>
          );
        })}

        <button className="btn m-dashed" onClick={() => setSheet(true)}>
          <Icon name="plus" size={16} /> Thêm dịch vụ phát sinh
        </button>

        {/* Ảnh tiếp nhận của cả đơn */}
        <section className="m-card">
          <span className="lbl">Ảnh tiếp nhận · {order.images.length}</span>
          <div className="m-photos">
            {order.images.map((im) => (
              <figure key={im.id} className="m-photo">
                <img src={im.imgUrl} alt="Ảnh tiếp nhận" />
                <button className="btn btn-sm" aria-label="Xóa ảnh" onClick={() => removePhoto(im.id)}><Icon name="x" size={14} /></button>
                <figcaption className="xs muted">{im.note}</figcaption>
              </figure>
            ))}
            <label className="btn m-shot">
              <Icon name="camera" size={22} /> Chụp
              <input type="file" accept="image/*" capture="environment" hidden onChange={onPickPhoto} />
            </label>
          </div>
          {photo && (
            <div className="col">
              <img src={photo.src} alt="Ảnh vừa chụp" className="m-preview" />
              <input className="in m-in" value={photo.note} onChange={(e) => setPhoto({ ...photo, note: e.target.value })} placeholder="Ghi chú lỗi vải, vết ố…" />
              <div className="m-actions">
                <button className="btn" onClick={() => setPhoto(null)}>Hủy</button>
                <button className="btn btn-primary" disabled={busy} onClick={savePhoto}>Lưu ảnh</button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Thanh dưới: tổng tiền mới và nút xong */}
      <footer className="m-foot">
        <div className="row">
          <div className="m-head-text">
            <span className="b small">Giá chính thức</span>
            <span className="xs muted">Lúc đặt {vnd(originalTotal)}</span>
          </div>
          <strong className="m-total">{vnd(newTotal)}</strong>
        </div>
        <button className="btn btn-primary btn-lg" disabled={busy || order.items.length === 0} onClick={finish}>
          Xong kiểm đồ <Icon name="next" size={16} /> Đang giặt
        </button>
      </footer>

      {/* Bảng thêm dịch vụ phát sinh */}
      {sheet && (
        <div className="m-sheet-back" onClick={() => setSheet(false)}>
          <div className="m-sheet" role="dialog" aria-label="Thêm dịch vụ phát sinh" onClick={(e) => e.stopPropagation()}>
            <h2>Thêm dịch vụ phát sinh</h2>
            <p className="m-warn">Chỉ thêm khi khách đã đồng ý qua điện thoại.</p>
            <a className="btn" href={`tel:${phone}`}><Icon name="phone" size={18} /> Gọi {order.customerName} · {phone}</a>
            <SearchBox value={extra.search} onChange={(v) => setExtra({ ...extra, search: v })} placeholder="Tìm dịch vụ…" />
            <div className="m-options" role="radiogroup">
              {shownServices.map((s) => (
                <label key={s.id} className={'m-option' + (String(s.id) === extra.serviceId ? ' on' : '')}>
                  <input type="radio" name="extra" value={s.id} checked={String(s.id) === extra.serviceId} onChange={(e) => setExtra({ ...extra, serviceId: e.target.value })} />
                  <span>{s.name}</span>
                  <span className="b">{vnd(s.price)}/{s.unit === 'KG' ? 'kg' : 'món'}</span>
                </label>
              ))}
              {shownServices.length === 0 && <Empty text="Không có dịch vụ phù hợp." />}
            </div>
            <label className="m-field">
              <span>Số lượng / số kg</span>
              <input className="in" type="number" inputMode="decimal" min="0.1" step="0.1" value={extra.quantity} onChange={(e) => setExtra({ ...extra, quantity: e.target.value })} />
            </label>
            <div className="m-actions">
              <button className="btn" onClick={() => setSheet(false)}>Chưa gọi được</button>
              <button className="btn btn-primary" disabled={busy} onClick={addExtra}>Khách đồng ý, thêm</button>
            </div>
          </div>
        </div>
      )}

      {toast}
    </>
  );
}
