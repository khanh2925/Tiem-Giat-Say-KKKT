import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { vnd, orderCode } from '../../utils/format';
import './DatLich.css';

const UNIT = { KG: 'kg', ITEM: 'món' };
const DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

// 4 ngày tới (hôm nay + 3 ngày) để chọn ngày lấy đồ
const DAYS = [0, 1, 2, 3].map(i => {
  const d = new Date();
  d.setDate(d.getDate() + i);
  return { dow: i === 0 ? 'Hôm nay' : DOW[d.getDay()], date: `${d.getDate()}/${d.getMonth() + 1}` };
});

// Màn Đặt lịch lấy đồ: tạo đơn online từ giỏ dịch vụ
export default function DatLich() {
  const { user } = useAuth();
  const [cart, setCart] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [areas, setAreas] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [promos, setPromos] = useState([]);
  const [error, setError] = useState('');

  const [place, setPlace] = useState(null);      // id địa chỉ, hoặc 'STORE' = tự mang tới tiệm
  const [newAddr, setNewAddr] = useState(null);  // form thêm địa chỉ { address, deliveryAreaId }
  const [day, setDay] = useState(0);
  const [sessionId, setSessionId] = useState(null);
  const [promoId, setPromoId] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [done, setDone] = useState(null);        // đơn vừa tạo

  // Tải giỏ, địa chỉ, khu vực, buổi, khuyến mãi
  useEffect(() => {
    Promise.all([
      api.get(`/api/carts/${user.id}`),
      api.get(`/api/customers/${user.id}/addresses`),
      api.get('/api/delivery-areas?activeOnly=true'),
      api.get('/api/delivery-sessions?activeOnly=true'),
      api.get('/api/promotions/active')
    ]).then(([c, a, ar, se, p]) => {
      setCart(c); setAddresses(a); setAreas(ar); setSessions(se); setPromos(p);
      setPlace((a.find(x => x.isDefault) || a[0])?.id ?? 'STORE');
      setSessionId(se[0]?.id ?? null);
    }).catch(e => setError(e.message));
  }, [user.id]);

  if (error) return <div className="empty err">{error}</div>;
  if (!cart) return <div className="empty">Đang tải…</div>;

  // Thêm địa chỉ mới: POST /api/customers/{id}/addresses
  async function addAddress(e) {
    e.preventDefault();
    try {
      const created = await api.post(`/api/customers/${user.id}/addresses`, { ...newAddr, deliveryAreaId: Number(newAddr.deliveryAreaId) || null });
      setAddresses([...addresses, created]);
      setPlace(created.id);
      setNewAddr(null);
    } catch (err) { setSaveError(err.message); }
  }

  // Tính tiền tạm: dịch vụ + phí khu vực − ưu đãi (nếu đủ số kg)
  const items = cart.items;
  const addr = addresses.find(a => a.id === place);
  const area = areas.find(a => a.id === addr?.deliveryAreaId);
  const fee = area ? area.feePerTurn : 0;
  const kg = items.filter(l => l.unit === 'KG').reduce((s, l) => s + l.quantity, 0);
  const promo = promos.find(p => p.id === Number(promoId));
  const promoOk = promo && kg >= promo.kg;
  const discount = promoOk ? Math.round(cart.total * promo.discount / 100) : 0;
  const grand = cart.total + fee - discount;
  const session = sessions.find(s => s.id === sessionId);
  const timeText = session ? `${session.name} ${DAYS[day].date} (${session.startTime.slice(0, 5)}–${session.endTime.slice(0, 5)})` : '';
  const placeText = place === 'STORE' ? 'Tự mang tới tiệm' : addr ? `${addr.address}${area ? ' · ' + area.name : ''}` : '';
  const canSubmit = items.length > 0 && (place === 'STORE' || area) && !saving;

  // Đặt hàng: POST /api/orders (gửi các dòng trong giỏ), xong thì xóa giỏ
  async function submit() {
    setSaving(true); setSaveError('');
    // Backend chưa có trường giờ hẹn và mã ưu đãi trong đơn nên ghi vào ghi chú cho tiệm
    const fullNote = [
      (place === 'STORE' ? 'Mang đồ tới tiệm: ' : 'Lấy đồ: ') + timeText,
      promo && 'Ưu đãi: ' + promo.name,
      note.trim()
    ].filter(Boolean).join('. ');
    try {
      const order = await api.post('/api/orders', {
        customerId: user.id,
        isPickup: place !== 'STORE',
        receiverName: user.name,
        receiverPhone: user.phoneNumber,
        receiverStreet: addr?.address || null,
        deliveryAreaId: place === 'STORE' ? null : addr.deliveryAreaId,
        note: fullNote,
        items: items.map(l => ({ serviceId: l.serviceId, quantity: l.quantity }))
      });
      await api.del(`/api/carts/${user.id}/items`).catch(() => {});
      setDone(order);
    } catch (e) { setSaveError(e.message); }
    setSaving(false);
  }

  // Màn đặt thành công
  if (done) {
    return (
      <div className="card dl-done">
        <div className="row" style={{ gap: 12 }}>
          <span className="dl-ok"><Icon name="check" size={22} /></span>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: 20 }}>Đã đặt lịch <span className="mono">{orderCode(done.id)}</span></h1>
            <span className="small muted">Tiệm đã nhận lịch, shipper sẽ gọi trước khi tới.</span>
          </div>
          <StatusChip status={done.status} />
        </div>
        <div className="dl-info">
          <span className="muted">{place === 'STORE' ? 'Mang đồ tới' : 'Lấy đồ'}</span><strong>{timeText}</strong>
          <span className="muted">Địa chỉ</span><span>{placeText}</span>
          {promo && <><span className="muted">Ưu đãi</span><span className="b" style={{ color: 'var(--accent-deep)' }}>{promo.name} (tiệm trừ khi báo giá)</span></>}
          <span className="muted">Tổng, gồm phí giao</span>
          <span className="row"><strong style={{ fontSize: 18, color: 'var(--accent-deep)' }}>{vnd(done.totalPrice)}</strong><span className="chip st-pending">Giá tạm tính</span></span>
        </div>
        <p className="xs muted">* Tiệm sẽ cân đồ thực tế khi nhận và chụp ảnh xác nhận trước khi giặt.</p>
        <div className="row">
          <Link to="/don-cua-toi" className="btn btn-primary" style={{ flex: 1 }}>Theo dõi đơn</Link>
          <Link to="/" className="btn">Đặt thêm đơn khác</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="dl">
      <div className="row" style={{ flexWrap: 'wrap', alignItems: 'baseline', gap: 12 }}>
        <h1 style={{ fontSize: 24 }}>Đặt lịch lấy đồ</h1>
        <span className="muted small">Điền 3 bước, shipper tới lấy đúng giờ bạn chọn.</span>
      </div>

      <div className="dl-grid">
        <div className="col" style={{ gap: 16 }}>
          {/* Bước 1: đồ cần giặt (lấy từ giỏ) */}
          <section className="card">
            <div className="dl-sec-head">
              <h2><span className="dl-num">1</span>Đồ cần giặt</h2>
              <Link to="/gio-hang" className="small b">Sửa giỏ</Link>
            </div>
            {items.length === 0 && <div className="empty">Chưa có dịch vụ nào. <Link to="/">Chọn dịch vụ</Link> trước khi đặt lịch.</div>}
            {items.map(l => (
              <div key={l.id} className="dl-line">
                <span style={{ flex: 1, minWidth: 0 }}>
                  <strong className="small" style={{ display: 'block' }}>{l.serviceName}</strong>
                  <span className="xs muted">{vnd(l.unitPrice)}/{UNIT[l.unit] || l.unit}</span>
                </span>
                <span className="b small">{l.quantity} {UNIT[l.unit] || l.unit}</span>
                <strong className="small dl-money">{vnd(l.subtotal)}</strong>
              </div>
            ))}
            <p className="xs muted" style={{ padding: '10px 18px 14px' }}>Số kg chỉ là ước lượng. * Tiệm sẽ cân đồ thực tế khi nhận và chụp ảnh xác nhận trước khi giặt.</p>
          </section>

          {/* Bước 2: địa chỉ lấy & giao, hoặc tự mang tới tiệm */}
          <section className="card card-pad col">
            <h2><span className="dl-num">2</span>Địa chỉ lấy &amp; giao</h2>
            <div className="dl-addrs" role="radiogroup" aria-label="Địa chỉ">
              {addresses.map(a => {
                const ar = areas.find(x => x.id === a.deliveryAreaId);
                return (
                  <button key={a.id} type="button" role="radio" aria-checked={place === a.id} disabled={!ar}
                    className={'dl-pick' + (place === a.id ? ' on' : '')} onClick={() => setPlace(a.id)}>
                    <strong className="small">{a.deliveryAreaName || 'Chưa có khu vực'}</strong>
                    <span className="xs ink2">{a.address}</span>
                    <span className="xs b dl-money">{ar ? vnd(ar.feePerTurn) + '/lượt' : 'Khu vực chưa phục vụ'}</span>
                  </button>
                );
              })}
              <button type="button" role="radio" aria-checked={place === 'STORE'} className={'dl-pick' + (place === 'STORE' ? ' on' : '')} onClick={() => setPlace('STORE')}>
                <strong className="small row"><Icon name="store" size={16} />Tự mang tới tiệm</strong>
                <span className="xs ink2">45 Lê Đức Thọ, Phường 6, Gò Vấp</span>
                <span className="xs b dl-money">Miễn phí giao nhận</span>
              </button>
              {!newAddr && <button type="button" className="dl-pick dl-add" onClick={() => setNewAddr({ address: '', deliveryAreaId: areas[0]?.id || '' })}>+ Địa chỉ khác</button>}
            </div>
            {newAddr && (
              <form className="grid-form" onSubmit={addAddress}>
                <label className="field"><span className="lbl">Số nhà, đường</span>
                  <input className="in" required value={newAddr.address} onChange={e => setNewAddr({ ...newAddr, address: e.target.value })} placeholder="VD: 12 Nguyễn Văn Lượng" />
                </label>
                <label className="field"><span className="lbl">Khu vực</span>
                  <select className="in" value={newAddr.deliveryAreaId} onChange={e => setNewAddr({ ...newAddr, deliveryAreaId: e.target.value })}>
                    {areas.map(a => <option key={a.id} value={a.id}>{a.name} · {vnd(a.feePerTurn)}/lượt</option>)}
                  </select>
                </label>
                <div className="row" style={{ alignSelf: 'end' }}>
                  <button type="submit" className="btn btn-primary">Lưu địa chỉ</button>
                  <button type="button" className="btn" onClick={() => setNewAddr(null)}>Hủy</button>
                </div>
              </form>
            )}
          </section>

          {/* Bước 3: ngày và buổi */}
          <section className="card card-pad col">
            <h2><span className="dl-num">3</span>{place === 'STORE' ? 'Mang đồ tới lúc' : 'Lấy đồ lúc'}</h2>
            <div className="dl-chips four">
              {DAYS.map((d, i) => (
                <button key={i} type="button" aria-pressed={day === i} className={'dl-chip' + (day === i ? ' on' : '')} onClick={() => setDay(i)}>
                  <span className="xs">{d.dow}</span><strong className="small">{d.date}</strong>
                </button>
              ))}
            </div>
            <div className="dl-chips">
              {sessions.map(s => (
                <button key={s.id} type="button" aria-pressed={sessionId === s.id} className={'dl-chip' + (sessionId === s.id ? ' on' : '')} onClick={() => setSessionId(s.id)}>
                  <strong className="small">{s.name}</strong><span className="xs">{s.startTime.slice(0, 5)}–{s.endTime.slice(0, 5)}</span>
                </button>
              ))}
            </div>
            <span className="xs muted">Giao lại sớm nhất sau 2 buổi kể từ lúc tiệm nhận đồ.</span>
          </section>

          <section className="card card-pad">
            <label className="field"><span className="lbl">Ghi chú cho tiệm / shipper</span>
              <textarea className="in" rows={2} value={note} onChange={e => setNote(e.target.value)} placeholder="VD: áo trắng giặt riêng, gọi trước 10 phút, gửi bảo vệ toà nhà…" />
            </label>
          </section>
        </div>

        {/* Tóm tắt đơn */}
        <aside className="card dl-sum">
          <h2 className="dl-sec-head">Tóm tắt đơn</h2>
          <div className="col small dl-sum-part">
            <div className="row"><span className="muted">Lúc</span><span className="spacer" /><strong>{timeText}</strong></div>
            <div className="row" style={{ alignItems: 'flex-start' }}><span className="muted">Tại</span><span className="spacer" /><span style={{ textAlign: 'right' }}>{placeText}</span></div>
          </div>
          <div className="col small dl-sum-part">
            <div className="row"><span className="ink2">Tiền dịch vụ ({items.length} dịch vụ)</span><span className="spacer" />{vnd(cart.total)}</div>
            <div className="row"><span className="ink2">Phí giao nhận</span><span className="spacer" />{vnd(fee)}</div>
            {promos.length > 0 && (
              <label className="field"><span className="lbl" style={{ marginTop: 4 }}>Mã khuyến mãi</span>
                <select className="in" value={promoId} onChange={e => setPromoId(e.target.value)}>
                  <option value="">Không dùng</option>
                  {promos.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
            )}
            {promo && !promoOk && <span className="xs" style={{ color: 'var(--warn-ink)' }}>Cần từ {promo.kg} kg (giỏ đang có {kg} kg). Tiệm sẽ xét lại khi cân đồ thực tế.</span>}
            {promoOk && <div className="row"><span className="ink2">Ưu đãi −{promo.discount}%</span><span className="spacer" /><span className="b dl-money">−{vnd(discount)}</span></div>}
            <div className="row dl-total">
              <span className="b">Tổng</span><span className="chip st-pending">Giá tạm tính</span>
              <span className="spacer" /><strong className="dl-big">{vnd(grand)}</strong>
            </div>
            <p className="xs muted">* Tiệm sẽ cân đồ thực tế khi nhận và chụp ảnh xác nhận trước khi giặt.</p>
            <p className="xs dl-warn">Bạn trả tiền <strong>một lần khi nhận lại đồ</strong> (quét VietQR khi shipper giao).</p>
            {saveError && <p className="err">{saveError}</p>}
            <button type="button" className="btn btn-primary btn-lg btn-wide" disabled={!canSubmit} onClick={submit}>
              {saving ? 'Đang đặt…' : 'Đặt lịch lấy đồ'}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
