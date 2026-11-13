import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { vnd } from '../../utils/format';
import './GioHang.css';

const UNIT = { KG: 'kg', ITEM: 'món' };

// Màn Giỏ dịch vụ: sửa số lượng, xóa, xem tổng tạm tính rồi sang đặt lịch
export default function GioHang() {
  const { user } = useAuth();
  const [cart, setCart] = useState(null);
  const [images, setImages] = useState({});   // serviceId -> ảnh (giỏ không trả ảnh nên lấy từ danh sách dịch vụ)
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const base = `/api/carts/${user.id}`;

  useEffect(() => {
    api.get(base).then(setCart).catch(e => setError(e.message));
    api.get('/api/services').then(list => setImages(Object.fromEntries(list.map(s => [s.id, s.imageUrl])))).catch(() => {});
  }, [base]);

  // Đổi số lượng 1 dòng (PUT), số lượng tối thiểu là 1
  async function setQty(line, quantity) {
    if (quantity < 1) return;
    try { setCart(await api.put(`${base}/items/${line.id}`, { serviceId: line.serviceId, quantity })); }
    catch (e) { setToast(e.message); }
  }

  // Xóa 1 dòng rồi tải lại giỏ
  async function remove(line) {
    try { await api.del(`${base}/items/${line.id}`); setCart(await api.get(base)); }
    catch (e) { setToast(e.message); }
  }

  if (error) return <div className="empty err">{error}</div>;
  if (!cart) return <div className="empty">Đang tải giỏ…</div>;

  const items = cart.items;
  const kg = items.filter(l => l.unit === 'KG').reduce((sum, l) => sum + l.quantity, 0);
  const pieces = items.filter(l => l.unit !== 'KG').reduce((sum, l) => sum + l.quantity, 0);

  return (
    <div className="gh">
      <h1>{items.length} dịch vụ đã chọn <span className="muted gh-sub">· {[kg && kg + ' kg', pieces && pieces + ' món'].filter(Boolean).join(', ') || 'trống'}</span></h1>

      {items.length === 0 ? (
        <div className="card empty col" style={{ alignItems: 'center' }}>
          <Icon name="bag" size={32} />
          <span>Giỏ đang trống.</span>
          <Link to="/" className="btn btn-primary">Chọn dịch vụ</Link>
        </div>
      ) : (
        <div className="gh-grid">
          <div className="col" style={{ gap: 10 }}>
            {items.map(l => (
              <div key={l.id} className="card gh-line">
                <img src={images[l.serviceId]} alt="" />
                <span className="col" style={{ flex: 1, minWidth: 0, gap: 4 }}>
                  <strong>{l.serviceName}</strong>
                  <span className="small muted">{vnd(l.unitPrice)}/{UNIT[l.unit] || l.unit}</span>
                  <span className="row">
                    <button type="button" className="gh-qty" onClick={() => setQty(l, l.quantity - 1)} disabled={l.quantity <= 1} aria-label="Giảm">−</button>
                    <span className="b" style={{ minWidth: 48, textAlign: 'center' }}>{l.quantity} {UNIT[l.unit] || l.unit}</span>
                    <button type="button" className="gh-qty plus" onClick={() => setQty(l, l.quantity + 1)} aria-label="Tăng">+</button>
                  </span>
                </span>
                <span className="col" style={{ alignItems: 'flex-end', alignSelf: 'stretch', justifyContent: 'space-between' }}>
                  <button type="button" className="gh-qty" onClick={() => remove(l)} aria-label={'Xóa ' + l.serviceName}><Icon name="x" size={16} /></button>
                  <strong className="gh-money">{vnd(l.subtotal)}</strong>
                </span>
              </div>
            ))}
            <Link to="/" className="small b">+ Thêm dịch vụ khác</Link>
          </div>

          <aside className="card card-pad col gh-sum">
            <div className="row"><span className="ink2">Tạm tính dịch vụ</span><span className="spacer" />{vnd(cart.total)}</div>
            <div className="row gh-total">
              <strong>Tổng</strong><span className="chip st-pending">Giá tạm tính</span>
              <span className="spacer" /><strong className="gh-big">{vnd(cart.total)}</strong>
            </div>
            <p className="xs muted">* Tiệm sẽ cân đồ thực tế khi nhận và chụp ảnh xác nhận trước khi giặt.</p>
            <p className="xs muted">Chưa gồm phí giao nhận.</p>
            <Link to="/dat-lich" className="btn btn-primary btn-lg btn-wide">Đặt lịch lấy đồ <Icon name="next" size={18} /></Link>
          </aside>
        </div>
      )}

      {toast && <div className="toast bad" role="status" onClick={() => setToast('')}>{toast}</div>}
    </div>
  );
}
