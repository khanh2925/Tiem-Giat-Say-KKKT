import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { PageHeader, Tabs, SearchBox, Loading, Empty, ErrorBox } from '../../components/common/ui';
import { api } from '../../services/api';
import { useAuth, useBase } from '../../context/AuthContext';
import { vnd, orderCode, initials, dateTime } from '../../utils/format';
import './TaoDon.css';

const UNIT = { KG: 'kg', ITEM: 'món' };
const stepOf = (service) => (service.unit === 'KG' ? 0.5 : 1);
// Gói hay gặp ở quầy: tìm dịch vụ có tên chứa `find`, đặt sẵn số kg
const PRESETS = [
  { find: 'giặt sấy thường', qty: 7, label: 'Giặt sấy 7 kg' },
  { find: 'giặt sấy thường', qty: 10, label: 'Giặt sấy 10 kg' },
  { find: 'chăn', qty: 1, label: 'Chăn mền' },
  { find: 'hấp áo vest', qty: 1, label: 'Hấp vest' }
];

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

  // ----- Dòng dịch vụ & Công thái học thao tác nhanh -----
  const qtyOf = (id) => lines.find(l => l.service.id === id)?.quantity || 0;

  const changeQty = (service, delta) => {
    const exists = lines.some(l => l.service.id === service.id);
    if (!exists && delta > 0) { setLines([...lines, { service, quantity: delta }]); return; }
    setLines(lines
      .map(l => (l.service.id === service.id ? { ...l, quantity: Math.max(0, Math.round((l.quantity + delta) * 10) / 10) } : l))
      .filter(l => l.quantity > 0));
  };

  const setExactQty = (service, val) => {
    const num = parseFloat(val);
    if (isNaN(num) || num <= 0) {
      setLines(lines.filter(l => l.service.id !== service.id));
      return;
    }
    const exists = lines.some(l => l.service.id === service.id);
    if (!exists) {
      setLines([...lines, { service, quantity: num }]);
    } else {
      setLines(lines.map(l => (l.service.id === service.id ? { ...l, quantity: num } : l)));
    }
  };

  const removeLine = (id) => setLines(lines.filter(l => l.service.id !== id));

  // Gói chọn nhanh: chỉ hiện gói tìm được dịch vụ thật (đổi tên dịch vụ thì gói tự ẩn, không bấm "hụt")
  const presets = PRESETS
    .map(p => ({ ...p, service: services.find(s => s.name.toLowerCase().includes(p.find)) }))
    .filter(p => p.service);
  const applyPreset = ({ service, qty }) => setLines(prev => [
    ...prev.filter(l => l.service.id !== service.id),
    { service, quantity: service.unit === 'KG' ? qty : 1 }
  ]);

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
        promotionId: promoOk ? Number(promotionId) : null,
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
            <span className="chip chip-ok td-ok no-print"><Icon name="check" size={18} /> ĐÃ TIẾP NHẬN</span>
            <span className="spacer" />
            <h2 style={{ margin: 0 }}>Đơn <span className="mono">{orderCode(created.id)}</span></h2>
          </div>
          <div className="td-info small">
            <span className="muted">Khách hàng</span><strong>{created.customerName}</strong>
            <span className="muted">Số điện thoại</span><span>{created.customerPhone}</span>
            <span className="muted">Thời gian nhận</span><span>{dateTime(created.receivedDate)}</span>
            <span className="muted">Nhân viên tiếp nhận</span><span>{created.receivingStaffName}</span>
            {created.discountAmount > 0 && (
              <>
                <span className="muted">Khuyến mãi</span><strong style={{ color: 'var(--brand-deep)' }}>{created.promotionName ? `${created.promotionName} (−${vnd(created.discountAmount)})` : `−${vnd(created.discountAmount)}`}</strong>
              </>
            )}
            <span className="muted">Tạm tính</span><strong className="td-money">{vnd(created.totalPrice)}</strong>
          </div>
          <div className="col small td-tight">
            {created.items.map(i => (
              <div key={i.detailId} className="row td-item-row">
                <span className="spacer">{i.serviceName} × {i.quantity} {UNIT[i.unit]}</span>
                <strong>{vnd(i.subtotal)}</strong>
              </div>
            ))}
          </div>
          {created.note && <p className="small ink2 td-pre">{created.note}</p>}
          <div className="td-notice">
            <Icon name="info" size={15} />
            <span className="xs">Giá chính thức được chốt sau khi kiểm đồ thực tế. Thu tiền một lần khi khách nhận lại đồ sạch.</span>
          </div>
          <div className="row no-print td-wrap" style={{ marginTop: 8 }}>
            <button type="button" className="btn btn-primary" onClick={() => window.print()}>
              <Icon name="printer" size={16} />In phiếu biên nhận
            </button>
            <Link to={`${base}/don-hang/${created.id}`} className="btn btn-secondary">
              Xem chi tiết đơn
            </Link>
            <span className="spacer" />
            <button type="button" className="btn btn-quiet" onClick={reset}>
              Tạo đơn mới
            </button>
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
      <PageHeader title="Tạo đơn giặt tại quầy" sub="Tiếp nhận đồ giặt, chọn khách hàng và thiết lập số lượng nhanh chóng.">
        <SearchBox value={serviceSearch} onChange={setServiceSearch} placeholder="Tìm nhanh dịch vụ…" style={{ width: 280 }} />
      </PageHeader>

      {/* Chip chọn nhanh gói hay gặp */}
      {presets.length > 0 && (
        <div className="td-quick-bar">
          <span className="small muted">Chọn nhanh</span>
          <div className="chip-quick-group">
            {presets.map(p => (
              <button key={p.label} type="button" className="chip-quick" onClick={() => applyPreset(p)}>
                <Icon name="plus" size={14} />{p.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="td">
        {/* Bên trái: Danh sách các món trong đơn hàng */}
        <section className="card td-order-box">
          <div className="td-line td-head">
            <span>#</span>
            <span>Dịch vụ</span>
            <span className="td-center">Số lượng / Kg</span>
            <span className="td-right">Thành tiền</span>
          </div>

          {lines.length === 0 && (
            <Empty text="Chưa có dịch vụ nào trong đơn. Chọn gói bên phải hoặc bấm các nút chọn nhanh phía trên." />
          )}

          {lines.map((l, idx) => (
            <div key={l.service.id} className="td-line">
              <button type="button" className="td-del" aria-label={`Bỏ ${l.service.name}`} onClick={() => removeLine(l.service.id)}>
                <Icon name="trash" size={16} />
              </button>
              <div className="td-min">
                <strong>{idx + 1}. {l.service.name}</strong>
                <span className="xs muted" style={{ display: 'block' }}>{vnd(l.service.price)}/{UNIT[l.service.unit]} · {l.service.categoryName}</span>
              </div>

              {/* Điều khiển số lượng công thái học */}
              <div className="col td-qty-box">
                <div className="td-qty">
                  <button type="button" aria-label="Giảm" onClick={() => changeQty(l.service, -stepOf(l.service))}>−</button>
                  <input
                    type="number"
                    inputMode="decimal"
                    step={stepOf(l.service)}
                    min="0"
                    className="td-qty-input"
                    value={l.quantity}
                    onChange={e => setExactQty(l.service, e.target.value)}
                    aria-label={`Số lượng ${l.service.name}`}
                  />
                  <span className="xs muted" style={{ width: 24, textAlign: 'left' }}>{UNIT[l.service.unit]}</span>
                  <button type="button" aria-label="Tăng" className="plus" onClick={() => changeQty(l.service, stepOf(l.service))}>+</button>
                </div>
                {/* Chip cộng nhanh cân nặng */}
                {l.service.unit === 'KG' && (
                  <div className="row" style={{ gap: 4 }}>
                    <button type="button" className="td-micro-chip" onClick={() => changeQty(l.service, 1)}>+1kg</button>
                    <button type="button" className="td-micro-chip" onClick={() => changeQty(l.service, 3)}>+3kg</button>
                    <button type="button" className="td-micro-chip" onClick={() => changeQty(l.service, 5)}>+5kg</button>
                  </div>
                )}
              </div>

              <strong className="td-right td-line-total">{vnd(l.service.price * l.quantity)}</strong>
            </div>
          ))}

          <div className="row td-note">
            <Icon name="edit" size={17} />
            <input
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="Ghi chú tình trạng đồ nhận: vết bẩn, rách nhẹ, đồ phai màu, yêu cầu riêng…"
              aria-label="Ghi chú đơn"
            />
            <div className="row" style={{ gap: 12, flex: 'none' }}>
              <span className="small ink2">Tổng tiền hàng:</span>
              <strong className="section-title" style={{ fontSize: 18, color: 'var(--brand-deep)' }}>{vnd(subtotal)}</strong>
            </div>
          </div>
        </section>

        {/* Bên phải: Thông tin khách hàng & Bảng chọn dịch vụ */}
        <aside className="card td-side">
          {/* Vùng chung: Khách hàng (Gestalt Common Region) */}
          <div className="td-customer-section">
            <span className="lbl" style={{ margin: 0 }}>Khách hàng</span>

            <form className="row" onSubmit={e => { e.preventDefault(); findCustomer(); }} style={{ gap: 8 }}>
              <SearchBox
                value={phoneSearch}
                onChange={v => { setPhoneSearch(v); setFoundCustomers(null); }}
                placeholder="Nhập SĐT hoặc tên khách…"
                type="search"
                inputMode="tel"
                style={{ flex: 1, minWidth: 0 }}
              />
              <button type="submit" className="btn btn-secondary" style={{ padding: '0 14px' }}>Tìm</button>
            </form>

            {customer && (
              <div className="td-cust">
                <span className="avatar">{initials(customer.name)}</span>
                <div className="td-min spacer">
                  <strong className="small">{customer.name}</strong>
                  <div className="xs ink2">{customer.phoneNumber} · {customer.email || 'Khách quen'}</div>
                </div>
                <button type="button" className="td-del" aria-label="Bỏ chọn khách" onClick={() => setCustomer(null)}>
                  <Icon name="x" size={16} />
                </button>
              </div>
            )}

            {!customer && foundCustomers?.length > 0 && (
              <div className="col" style={{ gap: 4 }}>
                <span className="xs muted">Khách hàng tìm thấy:</span>
                {foundCustomers.map(c => (
                  <button key={c.id} type="button" className="td-opt" onClick={() => pickCustomer(c)}>
                    <strong>{c.name}</strong> <span className="muted">· {c.phoneNumber}</span>
                  </button>
                ))}
              </div>
            )}

            {!customer && (
              <div className="td-walkin">
                <label className="lbl" htmlFor="walkin" style={{ fontSize: 12.5 }}>
                  {foundCustomers && foundCustomers.length === 0 ? 'Chưa có thông tin. ' : ''}Khách vãng lai: Tên khách (SĐT lấy ở ô tìm kiếm)
                </label>
                <input
                  id="walkin"
                  className="in"
                  style={{ height: 38, minHeight: 38 }}
                  value={walkInName}
                  onChange={e => setWalkInName(e.target.value)}
                  placeholder="VD: Anh Nam, Chị Hương…"
                />
              </div>
            )}
          </div>

          {/* Nhóm danh mục dịch vụ */}
          <div style={{ padding: '12px 16px' }}>
            <Tabs items={categories.map(c => ({ key: c, label: c }))} value={category} onChange={setCategory} />
          </div>

          {/* Lưới chọn dịch vụ */}
          <div style={{ padding: '12px 16px' }}>
            <ErrorBox text={loadError} />
            {!loadError && shownServices.length === 0 && (services.length ? <Empty text="Không tìm thấy dịch vụ nào." /> : <Loading />)}
            <div className="td-tiles">
              {shownServices.map(s => {
                const qty = qtyOf(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    className={'td-tile' + (qty ? ' on' : '')}
                    onClick={() => changeQty(s, stepOf(s))}
                    aria-label={`Thêm ${s.name}`}
                  >
                    <img src={s.imageUrl} alt="" className="td-img" />
                    {qty > 0 && <span className="td-badge">{qty}</span>}
                    <div className="td-min">
                      <span className="xs b td-name">{s.name}</span>
                      <strong className="xs td-money">{vnd(s.price)}/{UNIT[s.unit]}</strong>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Khuyến mãi & Nút Tạo đơn (10% Action CTA) */}
          <div className="col td-sum">
            <div className="row small td-between">
              <label htmlFor="promo" className="muted b">Khuyến mãi áp dụng:</label>
              <select id="promo" className="in td-select" value={promotionId} onChange={e => setPromotionId(e.target.value)}>
                <option value="">Không áp dụng</option>
                {promotions.map(p => <option key={p.id} value={p.id}>{p.name} (−{p.discount}%)</option>)}
              </select>
            </div>
            {promotion && (
              <p className={'xs ' + (promoOk ? 'ink2' : 'err')}>
                {promoOk
                  ? `Đủ điều kiện giảm ${promotion.discount}%: −${vnd(discount)}`
                  : `Cần tối thiểu ${promotion.kg} kg (đơn hiện có ${totalKg} kg)`}
              </p>
            )}

            <div className="row td-between td-baseline" style={{ paddingTop: 8, borderTop: '1px solid var(--rule)' }}>
              <div>
                <span className="small b" style={{ display: 'block' }}>Tạm tính đơn hàng</span>
                <span className="xs muted">Thu tiền khi giao đồ sạch</span>
              </div>
              <strong className="td-total">{vnd(subtotal - discount)}</strong>
            </div>

            <ErrorBox text={error} />

            {/* Nút Call To Action quan trọng nhất (10% Accent CTA) */}
            <button
              type="button"
              className="btn btn-action btn-lg btn-wide"
              disabled={saving}
              onClick={submit}
            >
              <Icon name="plus" size={18} stroke={2.4} />
              {saving ? 'Đang tạo đơn…' : 'Tạo đơn giặt mới'}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
