import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import { Loading, Empty, ErrorBox, useToast } from '../../components/common/ui';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { vnd } from '../../utils/format';
import { unit, TotalRow } from './KhachChung';

// Màn Giỏ dịch vụ: sửa số lượng, xóa, xem tổng tạm tính rồi sang đặt lịch
export default function GioHang() {
  const { user } = useAuth();
  const [cart, setCart] = useState(null);
  const [images, setImages] = useState({});   // serviceId -> ảnh (giỏ không trả ảnh nên lấy từ danh sách dịch vụ)
  const [error, setError] = useState('');
  const [toast, showToast] = useToast();
  const base = `/api/carts/${user.id}`;

  useEffect(() => {
    api.get(base).then(setCart).catch(e => setError(e.message));
    api.get('/api/services').then(list => setImages(Object.fromEntries(list.map(s => [s.id, s.imageUrl])))).catch(() => {});
  }, [base]);

  // Đổi số lượng 1 dòng (PUT), số lượng tối thiểu là 1
  async function setQty(line, quantity) {
    if (quantity < 1) return;
    try { setCart(await api.put(`${base}/items/${line.id}`, { serviceId: line.serviceId, quantity })); }
    catch (e) { showToast(e.message, true); }
  }

  // Xóa 1 dòng rồi tải lại giỏ
  async function remove(line) {
    try { await api.del(`${base}/items/${line.id}`); setCart(await api.get(base)); }
    catch (e) { showToast(e.message, true); }
  }

  if (error) return <ErrorBox text={error} />;
  if (!cart) return <Loading />;

  const items = cart.items;
  const kg = items.filter(l => l.unit === 'KG').reduce((sum, l) => sum + l.quantity, 0);
  const pieces = items.filter(l => l.unit !== 'KG').reduce((sum, l) => sum + l.quantity, 0);
  // Tổng khối lượng / số món (danh sách bên dưới đã thấy có mấy dịch vụ nên không đếm lại)
  const sub = [kg && kg + ' kg', pieces && pieces + ' món'].filter(Boolean).join(', ') || 'trống';

  return (
    <div className="kh-page">
      {items.length === 0 ? (
        <div className="card kh-card">
          <Empty text="Giỏ đang trống." />
          <Link to="/" className="btn btn-primary">Chọn dịch vụ</Link>
        </div>
      ) : (
        <div className="kh-main">
          <section className="card kh-card">
            <h2 className="section-title">Giỏ dịch vụ <span className="small muted">· {sub}</span></h2>
            <div>
              {items.map(l => (
                <div key={l.id} className="kh-line">
                  <img src={images[l.serviceId]} alt="" />
                  <span className="kh-grow">
                    <strong>{l.serviceName}</strong>
                    <span className="small muted">{vnd(l.unitPrice)}/{unit(l.unit)}</span>
                    <span className="kh-money">{vnd(l.subtotal)}</span>
                  </span>
                  <span className="kh-qty">
                    <button type="button" onClick={() => setQty(l, l.quantity - 1)} disabled={l.quantity <= 1} aria-label="Giảm">−</button>
                    <span>{l.quantity} {unit(l.unit)}</span>
                    <button type="button" onClick={() => setQty(l, l.quantity + 1)} aria-label="Tăng">+</button>
                  </span>
                  <button type="button" className="btn btn-sm btn-quiet" onClick={() => remove(l)} aria-label={'Xóa ' + l.serviceName}><Icon name="trash" size={16} /></button>
                </div>
              ))}
            </div>
            <Link to="/" className="small b">+ Thêm dịch vụ khác</Link>
          </section>

          <aside className="card kh-card kh-aside">
            <h2 className="section-title">Tóm tắt</h2>
            <div className="kh-sum"><span>Tạm tính dịch vụ</span><span>{vnd(cart.total)}</span></div>
            <TotalRow amount={cart.total} tentative />
            <p className="xs muted">Chưa gồm phí giao nhận.</p>
            <Link to="/dat-lich" className="btn btn-action btn-lg btn-wide">
              Đặt lịch lấy đồ <Icon name="next" size={18} />
            </Link>
          </aside>
        </div>
      )}
      {toast}
    </div>
  );
}
