import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../../services/api';
import Icon from '../../components/common/Icon';
import { orderCode, vnd } from '../../utils/format';
import './NhanVienMobile.css';

// Nhãn tình trạng bấm nhanh, bấm vào sẽ ghép vào ô tình trạng
const CONDITION_TAGS = ['Bình thường', 'Ố bẩn', 'Rách / sờn', 'Phai màu', 'Mất nút'];

// Thu nhỏ ảnh vừa chụp (tối đa 800px) rồi đổi ra chuỗi dataURL JPEG để gửi lên server
function readPhoto(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 800 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(img.src);
      resolve(canvas.toDataURL('image/jpeg', 0.7));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

export default function NVKiemDo() {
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
  const [toast, setToast] = useState(null);

  // Tải đơn + danh sách dịch vụ
  useEffect(() => {
    api.get(`/api/orders/${id}`).then(setOrder).catch((e) => setError(e.message));
    api.get('/api/services').then((list) => setServices(list.filter((s) => s.isActive))).catch(() => {});
  }, [id]);

  // Tự tắt thông báo
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  if (error) return <p className="err">{error}</p>;
  if (!order) return <p className="empty">Đang tải đơn…</p>;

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
      setToast('Đã lưu ảnh');
    } catch (e) {
      setToast(e.message.includes('too long') ? 'Máy chủ chưa nhận được ảnh này (chỉ lưu đường dẫn ảnh ngắn).' : e.message);
    }
    setBusy(false);
  }

  async function removePhoto(imageId) {
    try { setOrder(await api.del(`/api/orders/${id}/images/${imageId}`)); } catch (e) { setToast(e.message); }
  }

  // Thêm dịch vụ phát sinh (khách đã đồng ý qua điện thoại)
  async function addExtra() {
    if (!extra.serviceId) return setToast('Chọn 1 dịch vụ');
    setBusy(true);
    try {
      setOrder(await api.post(`/api/orders/${id}/details`, { serviceId: Number(extra.serviceId), quantity: Number(extra.quantity), itemCondition: '' }));
      setSheet(false);
      setExtra({ serviceId: '', quantity: 1, search: '' });
      setToast('Đã thêm dịch vụ');
    } catch (e) {
      setToast(e.message);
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
      navigate('/nhan-vien/hom-nay', { state: { msg: `${orderCode(order.id)} đã chuyển sang Đang giặt` } });
    } catch (e) {
      setToast(e.message);
      setBusy(false);
    }
  }

  const keyword = extra.search.trim().toLowerCase();
  const shownServices = services.filter((s) => s.name.toLowerCase().includes(keyword)).slice(0, 30);

  return (
    <>
      {/* Đầu trang: về danh sách, mã đơn, khách, nút gọi */}
      <div className="row" style={{ marginBottom: 12 }}>
        <button className="btn btn-quiet" style={{ width: 44, height: 44, padding: 0 }} aria-label="Về danh sách" onClick={() => navigate('/nhan-vien/hom-nay')}>
          <Icon name="back" size={20} />
        </button>
        <div className="col" style={{ gap: 0, flex: 1, minWidth: 0 }}>
          <strong style={{ fontSize: 16 }}>Kiểm đồ <span className="mono">{orderCode(order.id)}</span></strong>
          <span className="xs muted">{order.customerName} · {phone}</span>
        </div>
        <a className="btn" style={{ width: 44, height: 44, padding: 0 }} href={`tel:${phone}`} aria-label="Gọi khách"><Icon name="phone" size={18} /></a>
      </div>

      <div className="col" style={{ gap: 10 }}>
        {/* Từng món: đếm/cân thực tế + tình trạng */}
        {order.items.map((it) => {
          const v = valueOf(it);
          const isKg = it.unit === 'KG';
          const delta = isKg ? 0.1 : 1;
          return (
            <article key={it.detailId} className="m-card">
              <div className="row" style={{ alignItems: 'flex-start' }}>
                <div className="col" style={{ gap: 2, flex: 1 }}>
                  <strong style={{ fontSize: 15 }}>{it.serviceName}</strong>
                  <span className="xs muted">Khách khai {it.quantity.toLocaleString('vi-VN')} {isKg ? 'kg' : 'món'} · {vnd(it.unitPrice)}/{isKg ? 'kg' : 'món'}</span>
                </div>
                <strong className="small">{vnd(Number(v.quantity || 0) * it.unitPrice)}</strong>
              </div>

              <span className="lbl" style={{ margin: 0 }}>{isKg ? 'Cân thực tế' : 'Số lượng thực tế'}</span>
              <div className="row">
                <button className="btn m-step" aria-label="Giảm" onClick={() => step(it, -delta)}>−{isKg ? '0,1' : ''}</button>
                <label className="m-qty">
                  <input type="number" inputMode="decimal" step={delta} min="0" value={v.quantity} onChange={(e) => setEdit(it, { quantity: e.target.value })} />
                  <span className="small muted">{isKg ? 'kg' : 'món'}</span>
                </label>
                <button className="btn btn-primary m-step" aria-label="Tăng" onClick={() => step(it, delta)}>+{isKg ? '0,1' : ''}</button>
              </div>

              <span className="lbl" style={{ margin: 0 }}>Tình trạng lúc nhận</span>
              <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
                {CONDITION_TAGS.map((tag) => (
                  <button key={tag} className={'m-pill' + (v.itemCondition.split(', ').includes(tag) ? ' on' : '')} onClick={() => toggleTag(it, tag)}>{tag}</button>
                ))}
              </div>
              <input className="in" style={{ height: 44 }} value={v.itemCondition} onChange={(e) => setEdit(it, { itemCondition: e.target.value })} placeholder="Ghi thêm: vết ố ở tay áo…" />
            </article>
          );
        })}

        <button className="btn" style={{ height: 44, borderStyle: 'dashed', color: 'var(--accent-deep)' }} onClick={() => setSheet(true)}>
          <Icon name="plus" size={16} /> Thêm dịch vụ phát sinh
        </button>

        {/* Ảnh tiếp nhận của cả đơn */}
        <section className="m-card">
          <span className="lbl" style={{ margin: 0 }}>Ảnh tiếp nhận · {order.images.length}</span>
          <div className="row" style={{ overflowX: 'auto', alignItems: 'flex-start' }}>
            {order.images.map((im) => (
              <figure key={im.id} style={{ margin: 0, width: 120, flex: 'none', position: 'relative' }}>
                <img src={im.imgUrl} alt="Ảnh tiếp nhận" style={{ width: 120, height: 90, objectFit: 'cover', borderRadius: 10, display: 'block', background: 'var(--paper-2)' }} />
                <button className="btn btn-sm" style={{ position: 'absolute', top: 4, right: 4, width: 32, padding: 0 }} aria-label="Xóa ảnh" onClick={() => removePhoto(im.id)}><Icon name="x" size={14} /></button>
                <figcaption className="xs muted">{im.note}</figcaption>
              </figure>
            ))}
            <label className="btn" style={{ width: 90, height: 90, flex: 'none', flexDirection: 'column', gap: 2, borderStyle: 'dashed', borderColor: 'var(--accent)', background: 'var(--accent-soft)', color: 'var(--accent-deep)' }}>
              <Icon name="camera" size={22} /> Chụp
              <input type="file" accept="image/*" capture="environment" hidden onChange={onPickPhoto} />
            </label>
          </div>
          {photo && (
            <div className="col">
              <img src={photo.src} alt="Ảnh vừa chụp" style={{ width: '100%', borderRadius: 10 }} />
              <input className="in" style={{ height: 44 }} value={photo.note} onChange={(e) => setPhoto({ ...photo, note: e.target.value })} placeholder="Ghi chú lỗi vải, vết ố…" />
              <div className="m-actions">
                <button className="btn" onClick={() => setPhoto(null)}>Bỏ ảnh</button>
                <button className="btn btn-primary" disabled={busy} onClick={savePhoto}>Lưu ảnh</button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Thanh dưới: tổng tiền mới và nút xong */}
      <footer className="m-foot">
        <div className="row" style={{ alignItems: 'baseline' }}>
          <div className="col" style={{ gap: 0, flex: 1 }}>
            <span className="b small">Giá chính thức</span>
            <span className="xs muted">Lúc đặt {vnd(originalTotal)}</span>
          </div>
          <strong style={{ fontSize: 22, color: 'var(--accent-deep)' }}>{vnd(newTotal)}</strong>
        </div>
        <button className="btn btn-primary btn-lg" disabled={busy || order.items.length === 0} onClick={finish}>
          Xong kiểm đồ <Icon name="next" size={16} /> Đang giặt
        </button>
      </footer>

      {/* Bảng thêm dịch vụ phát sinh */}
      {sheet && (
        <div className="m-sheet-back" onClick={() => setSheet(false)}>
          <div className="m-sheet" role="dialog" aria-label="Thêm dịch vụ phát sinh" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 18 }}>Thêm dịch vụ phát sinh</h2>
            <p className="m-warn">Chỉ thêm khi khách đã đồng ý qua điện thoại.</p>
            <a className="btn" href={`tel:${phone}`}><Icon name="phone" size={18} /> Gọi {order.customerName} · {phone}</a>
            <input className="in" style={{ height: 44 }} type="search" value={extra.search} onChange={(e) => setExtra({ ...extra, search: e.target.value })} placeholder="Tìm dịch vụ…" />
            <div className="col" role="radiogroup" style={{ gap: 6, maxHeight: 260, overflowY: 'auto' }}>
              {shownServices.map((s) => (
                <label key={s.id} className="row" style={{ minHeight: 44, padding: '6px 10px', borderRadius: 10, border: '1px solid ' + (String(s.id) === extra.serviceId ? 'var(--accent)' : 'var(--rule)'), background: String(s.id) === extra.serviceId ? 'var(--accent-soft)' : 'var(--surface)' }}>
                  <input type="radio" name="extra" value={s.id} checked={String(s.id) === extra.serviceId} onChange={(e) => setExtra({ ...extra, serviceId: e.target.value })} />
                  <span className="small" style={{ flex: 1 }}>{s.name}</span>
                  <span className="small b">{vnd(s.price)}/{s.unit === 'KG' ? 'kg' : 'món'}</span>
                </label>
              ))}
              {shownServices.length === 0 && <p className="small muted">Không có dịch vụ phù hợp.</p>}
            </div>
            <label className="row">
              <span className="small" style={{ flex: 1 }}>Số lượng / số kg</span>
              <input className="in" style={{ width: 110, height: 44 }} type="number" inputMode="decimal" min="0.1" step="0.1" value={extra.quantity} onChange={(e) => setExtra({ ...extra, quantity: e.target.value })} />
            </label>
            <div className="m-actions">
              <button className="btn" onClick={() => setSheet(false)}>Chưa gọi được</button>
              <button className="btn btn-primary" disabled={busy} onClick={addExtra}>Khách đồng ý, thêm</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </>
  );
}
