import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { vnd, orderCode, initials, dateTime } from '../../utils/format';
import './TaoDon.css';

const UNIT = { KG: 'kg', ITEM: 'món' };
const stepOf = (service) => (service.unit === 'KG' ? 0.5 : 1); // theo kg thì tăng 0,5

// Nhân viên tạo đơn khi khách mang đồ tới quầy
export default function TaoDon() {
  const { user } = useAuth();
  const [services, setServices] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [category, setCategory] = useState('Tất cả');
  const [serviceSearch, setServiceSearch] = useState('');

  const [lines, setLines] = useState([]);           // [{ service, quantity }]
  const [phoneSearch, setPhoneSearch] = useState('');
  const [foundCustomers, setFoundCustomers] = useState(null); // null = chưa tìm
  const [customer, setCustomer] = useState(null);     // khách có tài khoản
  const [walkInName, setWalkInName] = useState('');   // khách vãng lai
  const [promotionId, setPromotionId] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState(null);       // đơn vừa tạo xong

  // Tải dịch vụ đang bán và khuyến mãi còn hạn
  useEffect(() => {
    api.get('/api/services').then(setServices).catch(e => setLoadError(e.message));
    api.get('/api/promotions/active').then(setPromotions).catch(() => {});
  }, []);

  // ----- Dòng dịch vụ -----
  const qtyOf = (id) => lines.find(l => l.service.id === id)?.quantity || 0;
  const changeQty = (service, delta) => {
    const exists = lines.some(l => l.service.id === service.id);
    if (!exists && delta > 0) { setLines([...lines, { service, quantity: delta }]); return; }
    setLines(lines
      .map(l => (l.service.id === service.id ? { ...l, quantity: l.quantity + delta } : l))
      .filter(l => l.quantity > 0));
  };
  const removeLine = (id) => setLines(lines.filter(l => l.service.id !== id));

  // ----- Tiền -----
  const subtotal = lines.reduce((sum, l) => sum + l.service.price * l.quantity, 0);
  const totalKg = lines.filter(l => l.service.unit === 'KG').reduce((sum, l) => sum + l.quantity, 0);
  const promotion = promotions.find(p => String(p.id) === promotionId);
  const promoOk = promotion && totalKg >= (promotion.kg || 0);
  const discount = promoOk ? Math.round(subtotal * promotion.discount / 100) : 0;

  // ----- Khách -----
  const findCustomer = async () => {
    if (!phoneSearch.trim()) return;
    try {
      setFoundCustomers(await api.get('/api/customers?keyword=' + encodeURIComponent(phoneSearch.trim())));
    } catch (e) { setError(e.message); }
  };
  const pickCustomer = (c) => { setCustomer(c); setFoundCustomers(null); };

  // ----- Tạo đơn -----
  const submit = async () => {
    setError('');
    if (lines.length === 0) return setError('Chưa chọn dịch vụ nào.');
    if (!customer && (!walkInName.trim() || !phoneSearch.trim())) return setError('Chọn khách hoặc nhập tên + SĐT khách vãng lai.');
    const fullNote = [note.trim(), promoOk ? `Khuyến mãi: ${promotion.name} (−${vnd(discount)})` : ''].filter(Boolean).join('\n');
    setSaving(true);
    try {
      const order = await api.post('/api/orders/counter', {
        customerId: customer?.id ?? null,
        customerName: customer ? undefined : walkInName.trim(),
        customerPhone: customer ? undefined : phoneSearch.trim(),
        isPickup: false,
        receivingStaffId: user.id,
        note: fullNote || null,
        items: lines.map(l => ({ serviceId: l.service.id, quantity: l.quantity }))
      });
      setCreated(order);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setLines([]); setCustomer(null); setWalkInName(''); setPhoneSearch(''); setFoundCustomers(null);
    setPromotionId(''); setNote(''); setCreated(null); setError('');
  };

  // ----- Đã tạo xong: phiếu biên nhận để in -----
  if (created) {
    return (
      <div className="page" style={{ alignItems: 'center' }}>
        <div className="card card-pad col" style={{ width: 'min(560px, 100%)', gap: 14 }}>
          <div className="row" style={{ gap: 12 }}>
            <span className="chip chip-ok no-print" style={{ padding: 8 }}><Icon name="check" /></span>
            <h2 style={{ flex: 1, fontSize: 18 }}>Đã tạo đơn <span className="mono" style={{ fontSize: 22 }}>{orderCode(created.id)}</span></h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: '6px 12px', padding: '12px 16px', borderRadius: 8, background: 'var(--paper)' }} className="small">
            <span className="muted">Khách</span><strong>{created.customerName}</strong>
            <span className="muted">SĐT</span><span>{created.customerPhone}</span>
            <span className="muted">Nhận lúc</span><span>{dateTime(created.receivedDate)}</span>
            <span className="muted">Nhân viên</span><span>{created.receivingStaffName}</span>
            <span className="muted">Tạm tính</span><strong style={{ fontSize: 18, color: 'var(--accent-deep)' }}>{vnd(created.totalPrice)}</strong>
          </div>
          <div className="col small" style={{ gap: 4 }}>
            {created.items.map(i => (
              <div key={i.detailId} className="row"><span style={{ flex: 1 }}>{i.serviceName} × {i.quantity} {UNIT[i.unit]}</span><span>{vnd(i.subtotal)}</span></div>
            ))}
          </div>
          {created.note && <p className="small ink2" style={{ whiteSpace: 'pre-line' }}>{created.note}</p>}
          <p className="xs muted">Giá chính thức chốt sau khi kiểm đồ. Thu tiền một lần khi khách nhận lại đồ.</p>
          <div className="row no-print" style={{ flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={() => window.print()}><Icon name="printer" />In phiếu biên nhận</button>
            <Link to={`/quan-ly/don-hang/${created.id}`} className="btn">Mở chi tiết đơn</Link>
            <button type="button" className="btn btn-quiet" style={{ marginLeft: 'auto', color: 'var(--accent-deep)' }} onClick={reset}>Tạo đơn khác</button>
          </div>
        </div>
      </div>
    );
  }

  // Lọc dịch vụ theo nhóm và ô tìm
  const categories = ['Tất cả', ...new Set(services.map(s => s.categoryName).filter(Boolean))];
  const shownServices = services.filter(s =>
    (category === 'Tất cả' || s.categoryName === category) &&
    s.name.toLowerCase().includes(serviceSearch.trim().toLowerCase()));

  return (
    <>
      <header className="td-top">
        <h1>Tạo đơn tại quầy</h1>
        <label className="row in" style={{ marginLeft: 'auto', width: 300, height: 36 }}>
          <Icon name="search" size={16} style={{ color: 'var(--muted)' }} />
          <span className="sr">Tìm dịch vụ</span>
          <input type="search" value={serviceSearch} onChange={e => setServiceSearch(e.target.value)} placeholder="Tìm dịch vụ"
            style={{ flex: 1, minWidth: 0, border: 0, outline: 'none', background: 'transparent' }} />
        </label>
      </header>

      <div className="td">
        {/* Bên trái: các dòng dịch vụ của đơn */}
        <section className="card td-lines">
          <div className="head"><span>#</span><span>Dịch vụ</span><span style={{ textAlign: 'center' }}>Số lượng</span><span className="num" style={{ textAlign: 'right' }}>Đơn giá</span><span style={{ textAlign: 'right' }}>Thành tiền</span></div>
          {lines.length === 0 && (
            <p className="empty"><Icon name="bag" size={28} /><br />Chưa có dịch vụ nào trong đơn.<br />Bấm vào dịch vụ bên phải để thêm.</p>
          )}
          {lines.map((l, idx) => (
            <div key={l.service.id} className="td-line">
              <button type="button" className="icon-btn" aria-label={`Bỏ ${l.service.name}`} onClick={() => removeLine(l.service.id)}><Icon name="trash" size={15} /></button>
              <span className="row" style={{ minWidth: 0, gap: 10 }}>
                <img src={l.service.imageUrl} alt="" className="td-img" />
                <span style={{ minWidth: 0 }}><strong>{idx + 1}. {l.service.name}</strong><br /><span className="xs muted">{l.service.categoryName}</span></span>
              </span>
              <span className="qty">
                <button type="button" aria-label="Giảm" onClick={() => changeQty(l.service, -stepOf(l.service))}>−</button>
                <span>{l.quantity} {UNIT[l.service.unit]}</span>
                <button type="button" aria-label="Tăng" className="plus" onClick={() => changeQty(l.service, stepOf(l.service))}>+</button>
              </span>
              <span className="ink2" style={{ textAlign: 'right' }}>{vnd(l.service.price)}</span>
              <strong style={{ textAlign: 'right' }}>{vnd(l.service.price * l.quantity)}</strong>
            </div>
          ))}
          <div className="row" style={{ padding: '10px 16px', gap: 16 }}>
            <Icon name="edit" size={16} style={{ color: 'var(--muted)' }} />
            <input value={note} onChange={e => setNote(e.target.value)} placeholder="Ghi chú tình trạng đồ / yêu cầu riêng…" aria-label="Ghi chú đơn"
              style={{ flex: 1, minWidth: 0, border: 0, borderBottom: '1px solid var(--rule-2)', padding: '6px 0', outline: 'none', background: 'transparent' }} />
            <span className="small ink2">Tổng tiền hàng</span>
            <strong style={{ fontSize: 16 }}>{vnd(subtotal)}</strong>
          </div>
        </section>

        {/* Bên phải: khách, dịch vụ, tổng tiền */}
        <aside className="card td-side">
          <div className="col">
            <label className="row in" style={{ height: 38, paddingRight: 4 }}>
              <Icon name="phone" size={16} style={{ color: 'var(--muted)' }} />
              <span className="sr">Tìm khách theo SĐT hoặc tên</span>
              <input type="tel" value={phoneSearch} placeholder="Tìm khách theo SĐT hoặc tên"
                onChange={e => { setPhoneSearch(e.target.value); setFoundCustomers(null); }}
                onKeyDown={e => e.key === 'Enter' && findCustomer()}
                style={{ flex: 1, minWidth: 0, border: 0, outline: 'none', background: 'transparent' }} />
              <button type="button" className="btn btn-sm" style={{ height: 28, background: 'var(--ink)', color: '#fff' }} onClick={findCustomer}>Tìm</button>
            </label>

            {customer && (
              <div className="cust-pick">
                <span className="avatar">{initials(customer.name)}</span>
                <span style={{ flex: 1, minWidth: 0 }}><strong className="small">{customer.name}</strong><br /><span className="xs ink2">{customer.phoneNumber} · {customer.email}</span></span>
                <button type="button" className="icon-btn" aria-label="Bỏ chọn khách" onClick={() => setCustomer(null)}><Icon name="x" size={15} /></button>
              </div>
            )}

            {!customer && foundCustomers?.map(c => (
              <button key={c.id} type="button" className="cust-opt" onClick={() => pickCustomer(c)}>
                <strong>{c.name}</strong> <span className="muted">· {c.phoneNumber}</span>
              </button>
            ))}

            {/* Không có tài khoản: nhập tên khách vãng lai, SĐT lấy từ ô tìm */}
            {!customer && (
              <div style={{ padding: 10, border: '1px dashed var(--rule-2)', borderRadius: 8 }}>
                <label className="lbl" htmlFor="walkin">
                  {foundCustomers?.length === 0 ? 'Chưa có khách này. ' : ''}Khách vãng lai: họ tên (SĐT lấy ở ô trên)
                </label>
                <input id="walkin" className="in" style={{ height: 36 }} value={walkInName} onChange={e => setWalkInName(e.target.value)} placeholder="VD: Phạm Thu Hà" />
              </div>
            )}
          </div>

          <div className="cat-row" role="tablist" aria-label="Nhóm dịch vụ">
            {categories.map(c => (
              <button key={c} type="button" role="tab" aria-selected={category === c} className={'tab' + (category === c ? ' on' : '')} onClick={() => setCategory(c)}>{c}</button>
            ))}
          </div>

          <div>
            {loadError && <p className="err">{loadError}</p>}
            {!loadError && shownServices.length === 0 && <p className="small muted">{services.length ? 'Không tìm thấy dịch vụ nào.' : 'Đang tải dịch vụ…'}</p>}
            <div className="tiles">
              {shownServices.map(s => {
                const qty = qtyOf(s.id);
                return (
                  <button key={s.id} type="button" className={'tile-btn' + (qty ? ' on' : '')} onClick={() => changeQty(s, stepOf(s))} aria-label={`Thêm ${s.name}`}>
                    <img src={s.imageUrl} alt="" className="td-img" style={{ width: 44, height: 44 }} />
                    {qty > 0 && <span className="badge">{qty}</span>}
                    <span style={{ minWidth: 0 }}>
                      <span className="xs b" style={{ display: 'block', lineHeight: 1.3 }}>{s.name}</span>
                      <strong className="xs" style={{ color: 'var(--accent-deep)' }}>{vnd(s.price)}/{UNIT[s.unit]}</strong>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="col" style={{ borderBottom: 0, boxShadow: '0 -4px 12px rgba(16,24,40,.04)' }}>
            <div className="row small" style={{ justifyContent: 'space-between' }}>
              <label htmlFor="promo" className="muted">Khuyến mãi</label>
              <select id="promo" className="in" style={{ width: 'auto', height: 34, maxWidth: 260 }} value={promotionId} onChange={e => setPromotionId(e.target.value)}>
                <option value="">Không áp dụng</option>
                {promotions.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            {promotion && (
              <p className={'xs ' + (promoOk ? 'ink2' : 'err')}>
                {promoOk ? `Giảm ${promotion.discount}%: −${vnd(discount)} · sẽ ghi vào ghi chú đơn` : `Cần từ ${promotion.kg} kg (đơn đang có ${totalKg} kg)`}
              </p>
            )}
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span className="small b">Tạm tính <span className="xs muted" style={{ fontWeight: 400 }}>· trả khi nhận đồ</span></span>
              <strong className="total-big">{vnd(subtotal)}</strong>
            </div>
            {error && <p role="alert" className="err">{error}</p>}
            <button type="button" className="btn btn-primary btn-lg btn-wide" disabled={saving} onClick={submit}>
              {saving ? 'Đang tạo…' : 'TẠO ĐƠN'}
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}
