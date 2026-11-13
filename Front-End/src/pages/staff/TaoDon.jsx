import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import { PageHeader, Tabs, SearchBox, Loading, Empty, ErrorBox } from '../../components/common/ui';
import { api } from '../../services/api';
import { useAuth, useBase } from '../../context/AuthContext';
import { vnd, orderCode, initials, dateTime } from '../../utils/format';
import './TaoDon.css';

const UNIT = { KG: 'kg', ITEM: 'món' };
const stepOf = (service) => (service.unit === 'KG' ? 0.5 : 1); // theo kg thì tăng 0,5

// Nhân viên tạo đơn khi khách mang đồ tới quầy
export default function TaoDon() {
  const base = useBase();   // '/admin' hoặc '/employee'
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
    if (!customer && (!walkInName.trim() || !phoneSearch.trim())) return setError('Chọn khách hoặc nhập họ tên + số điện thoại khách vãng lai.');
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
      <div className="page td-done">
        <div className="card card-pad col td-receipt">
          <div className="row">
            <span className="chip chip-ok td-ok no-print"><Icon name="check" /></span>
            <h2>Đã tạo đơn <span className="mono">{orderCode(created.id)}</span></h2>
          </div>
          <div className="td-info small">
            <span className="muted">Khách</span><strong>{created.customerName}</strong>
            <span className="muted">SĐT</span><span>{created.customerPhone}</span>
            <span className="muted">Nhận lúc</span><span>{dateTime(created.receivedDate)}</span>
            <span className="muted">Nhân viên</span><span>{created.receivingStaffName}</span>
            <span className="muted">Tạm tính</span><strong className="td-money">{vnd(created.totalPrice)}</strong>
          </div>
          <div className="col small td-tight">
            {created.items.map(i => (
              <div key={i.detailId} className="row"><span className="spacer">{i.serviceName} × {i.quantity} {UNIT[i.unit]}</span><span>{vnd(i.subtotal)}</span></div>
            ))}
          </div>
          {created.note && <p className="small ink2 td-pre">{created.note}</p>}
          <p className="xs muted">Giá chính thức chốt sau khi kiểm đồ. Thu tiền một lần khi khách nhận lại đồ.</p>
          <div className="row no-print td-wrap">
            <button type="button" className="btn btn-primary" onClick={() => window.print()}><Icon name="printer" />In phiếu biên nhận</button>
            <Link to={`${base}/don-hang/${created.id}`} className="btn">Mở chi tiết đơn</Link>
            <span className="spacer" />
            <button type="button" className="btn btn-quiet" onClick={reset}>Tạo đơn khác</button>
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
    <div className="page">
      <PageHeader title="Tạo đơn tại quầy" sub="Chọn khách, bấm dịch vụ bên phải để thêm vào đơn.">
        <SearchBox value={serviceSearch} onChange={setServiceSearch} placeholder="Tìm dịch vụ" />
      </PageHeader>

      <div className="td">
        {/* Bên trái: các dòng dịch vụ của đơn */}
        <section className="card">
          <div className="td-line td-head"><span>#</span><span>Dịch vụ</span><span className="td-center">Số lượng</span><span className="td-right">Đơn giá</span><span className="td-right">Thành tiền</span></div>
          {lines.length === 0 && <Empty text="Chưa có dịch vụ nào trong đơn. Bấm vào dịch vụ bên phải để thêm." />}
          {lines.map((l, idx) => (
            <div key={l.service.id} className="td-line">
              <button type="button" className="td-del" aria-label={`Bỏ ${l.service.name}`} onClick={() => removeLine(l.service.id)}><Icon name="trash" size={15} /></button>
              <span className="row td-min">
                <img src={l.service.imageUrl} alt="" className="td-img" />
                <span className="td-min"><strong>{idx + 1}. {l.service.name}</strong><br /><span className="xs muted">{l.service.categoryName}</span></span>
              </span>
              <span className="td-qty">
                <button type="button" aria-label="Giảm" onClick={() => changeQty(l.service, -stepOf(l.service))}>−</button>
                <span>{l.quantity} {UNIT[l.service.unit]}</span>
                <button type="button" aria-label="Tăng" className="plus" onClick={() => changeQty(l.service, stepOf(l.service))}>+</button>
              </span>
              <span className="ink2 td-right">{vnd(l.service.price)}</span>
              <strong className="td-right">{vnd(l.service.price * l.quantity)}</strong>
            </div>
          ))}
          <div className="row td-note">
            <Icon name="edit" size={16} />
            <input value={note} onChange={e => setNote(e.target.value)} placeholder="Ghi chú tình trạng đồ / yêu cầu riêng…" aria-label="Ghi chú đơn" />
            <span className="small ink2">Tổng tiền hàng</span>
            <strong className="section-title">{vnd(subtotal)}</strong>
          </div>
        </section>

        {/* Bên phải: khách, dịch vụ, tổng tiền */}
        <aside className="card td-side">
          <div className="col">
            {/* Tìm khách: gõ rồi Enter hoặc bấm Tìm */}
            <form className="row" onSubmit={e => { e.preventDefault(); findCustomer(); }}>
              <SearchBox value={phoneSearch} onChange={v => { setPhoneSearch(v); setFoundCustomers(null); }}
                placeholder="Tìm khách theo SĐT hoặc tên" style={{ flex: 1, minWidth: 0 }} />
              <button type="submit" className="btn">Tìm</button>
            </form>

            {customer && (
              <div className="td-cust">
                <span className="avatar">{initials(customer.name)}</span>
                <span className="td-min spacer"><strong className="small">{customer.name}</strong><br /><span className="xs ink2">{customer.phoneNumber} · {customer.email}</span></span>
                <button type="button" className="td-del" aria-label="Bỏ chọn khách" onClick={() => setCustomer(null)}><Icon name="x" size={15} /></button>
              </div>
            )}

            {!customer && foundCustomers?.map(c => (
              <button key={c.id} type="button" className="td-opt" onClick={() => pickCustomer(c)}>
                <strong>{c.name}</strong> <span className="muted">· {c.phoneNumber}</span>
              </button>
            ))}

            {/* Không có tài khoản: nhập tên khách vãng lai, SĐT lấy từ ô tìm */}
            {!customer && (
              <div className="td-walkin">
                <label className="lbl" htmlFor="walkin">
                  {foundCustomers?.length === 0 ? 'Chưa có khách này. ' : ''}Khách vãng lai: họ tên (SĐT lấy ở ô trên)
                </label>
                <input id="walkin" className="in" value={walkInName} onChange={e => setWalkInName(e.target.value)} placeholder="VD: Phạm Thu Hà" />
              </div>
            )}
          </div>

          <div>
            <Tabs items={categories.map(c => ({ key: c, label: c }))} value={category} onChange={setCategory} />
          </div>

          <div>
            <ErrorBox text={loadError} />
            {!loadError && shownServices.length === 0 && (services.length ? <Empty text="Không tìm thấy dịch vụ nào." /> : <Loading />)}
            <div className="td-tiles">
              {shownServices.map(s => {
                const qty = qtyOf(s.id);
                return (
                  <button key={s.id} type="button" className={'td-tile' + (qty ? ' on' : '')} onClick={() => changeQty(s, stepOf(s))} aria-label={`Thêm ${s.name}`}>
                    <img src={s.imageUrl} alt="" className="td-img" />
                    {qty > 0 && <span className="td-badge">{qty}</span>}
                    <span className="td-min">
                      <span className="xs b td-name">{s.name}</span>
                      <strong className="xs td-money">{vnd(s.price)}/{UNIT[s.unit]}</strong>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="col td-sum">
            <div className="row small td-between">
              <label htmlFor="promo" className="muted">Khuyến mãi</label>
              <select id="promo" className="in td-select" value={promotionId} onChange={e => setPromotionId(e.target.value)}>
                <option value="">Không áp dụng</option>
                {promotions.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            {promotion && (
              <p className={'xs ' + (promoOk ? 'ink2' : 'err')}>
                {promoOk ? `Giảm ${promotion.discount}%: −${vnd(discount)} · sẽ ghi vào ghi chú đơn` : `Cần từ ${promotion.kg} kg (đơn đang có ${totalKg} kg)`}
              </p>
            )}
            <div className="row td-between td-baseline">
              <span className="small b">Tạm tính <span className="xs muted">· trả khi nhận đồ</span></span>
              <strong className="td-total">{vnd(subtotal)}</strong>
            </div>
            <ErrorBox text={error} />
            <button type="button" className="btn btn-primary btn-lg btn-wide" disabled={saving} onClick={submit}>
              {saving ? 'Đang tạo…' : 'Tạo đơn'}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
