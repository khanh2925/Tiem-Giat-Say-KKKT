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

  // ----- Đã tạo xong: trái là thông tin tiếp nhận, phải là món + tiền + nút in (cùng khung 2 cột với màn tạo đơn) -----
  if (created) {
    return (
      <div className="page">
        <div className="td td-done">
          <section className="card card-pad col td-receipt">
            <div className="row td-done-head">
              <span className="td-ok"><Icon name="check" size={26} /></span>
              <div>
                <h2>Đã tiếp nhận đơn</h2>
                <div className="row"><span className="mono td-code">{orderCode(created.id)}</span><StatusChip status={created.status} /></div>
              </div>
            </div>
            <dl className="td-info">
              <div><dt>Khách hàng</dt><dd>{created.customerName}</dd></div>
              <div><dt>Số điện thoại</dt><dd>{created.customerPhone}</dd></div>
              <div><dt>Thời gian nhận</dt><dd>{dateTime(created.receivedDate)}</dd></div>
              <div><dt>Nhân viên tiếp nhận</dt><dd>{created.receivingStaffName}</dd></div>
            </dl>
            {created.note && <p className="small ink2 td-pre">{created.note}</p>}
            {/* Các bước tiếp theo của đơn tại quầy; bước đầu có nút làm ngay */}
            <ol className="td-next">
              <li>
                <span className="td-next-icon"><Icon name="scale" size={18} /></span>
                <div><strong>Cân, kiểm đồ, chụp ảnh</strong><span className="small ink2">Ghi tình trạng từng món, chốt giá chính thức</span></div>
                <Link to={`${base}/kiem-do/${created.id}`} className="btn btn-primary">Kiểm đồ ngay<Icon name="next" size={16} /></Link>
              </li>
              <li>
                <span className="td-next-icon"><Icon name="washer" size={18} /></span>
                <div><strong>Giặt sấy</strong><span className="small ink2">Xong thì báo "Giặt xong" ở chi tiết đơn</span></div>
              </li>
              <li>
                <span className="td-next-icon"><Icon name="card" size={18} /></span>
                <div><strong>Khách nhận lại đồ, thu tiền</strong><span className="small ink2">Thu một lần lúc trả đồ, thu xong đơn tự hoàn tất</span></div>
              </li>
            </ol>
          </section>

          <aside className="card card-pad col td-receipt">
            <h2 className="section-title">Đồ trong đơn</h2>
            <div className="col small td-tight">
              {created.items.map(i => (
                <div key={i.detailId} className="row td-item-row">
                  <span className="spacer">{i.serviceName} × {i.quantity} {UNIT[i.unit]}</span>
                  <strong>{vnd(i.subtotal)}</strong>
                </div>
              ))}
            </div>
            {created.discountAmount > 0 && (
              <div className="row small td-between"><span>Khuyến mãi{created.promotionName ? ` (${created.promotionName})` : ''}</span><strong className="td-money">−{vnd(created.discountAmount)}</strong></div>
            )}
            <div className="row td-between td-baseline">
              <span className="b">Tạm tính <span className="chip st-pending">Thu khi trả đồ</span></span>
              <strong className="td-total">{vnd(created.totalPrice)}</strong>
            </div>
            <div className="col no-print td-foot" style={{ gap: 8 }}>
              <button type="button" className="btn btn-primary btn-lg btn-wide" onClick={() => window.print()}><Icon name="printer" size={16} />In phiếu biên nhận</button>
              <div className="row" style={{ gap: 8 }}>
                <Link to={`${base}/don-hang/${created.id}`} className="btn spacer">Xem chi tiết đơn</Link>
                <button type="button" className="btn spacer" onClick={reset}>Tạo đơn mới</button>
              </div>
            </div>
          </aside>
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
      <PageHeader title="Tạo đơn tại quầy" />

      <div className="td">
        {/* Trái: chọn dịch vụ (tìm, gói hay gặp, nhóm, lưới dịch vụ) */}
        <section className="card td-pick">
          <div className="td-pick-head">
            <SearchBox value={serviceSearch} onChange={setServiceSearch} placeholder="Tìm dịch vụ…" style={{ width: 260 }} />
            {presets.map(p => (
              <button key={p.label} type="button" className="chip-quick" onClick={() => applyPreset(p)}>
                <Icon name="plus" size={14} />{p.label}
              </button>
            ))}
          </div>
          <div className="td-cats">
            <Tabs items={categories.map(c => ({ key: c, label: c }))} value={category} onChange={setCategory} />
          </div>
          <div className="td-tiles">
            <ErrorBox text={loadError} />
            {!loadError && shownServices.length === 0 && (services.length ? <Empty text="Không tìm thấy dịch vụ nào." /> : <Loading />)}
            {shownServices.map(s => {
              const qty = qtyOf(s.id);
              return (
                <button key={s.id} type="button" className={'td-tile' + (qty ? ' on' : '')} onClick={() => changeQty(s, stepOf(s))} aria-label={`Thêm ${s.name}`}>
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
        </section>

        {/* Phải: đơn đang tạo (khách, các món, ghi chú, tiền, nút tạo đơn luôn ở đáy) */}
        <aside className="card td-side">
          <div className="td-customer-section">
            <form className="row" onSubmit={e => { e.preventDefault(); findCustomer(); }} style={{ gap: 8 }}>
              <SearchBox
                value={phoneSearch}
                onChange={v => { setPhoneSearch(v); setFoundCustomers(null); }}
                placeholder="SĐT hoặc tên khách…"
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
              <div className="col td-found">
                {foundCustomers.map(c => (
                  <button key={c.id} type="button" className="td-opt" onClick={() => pickCustomer(c)}>
                    <strong>{c.name}</strong> <span className="muted">· {c.phoneNumber}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Khách chưa có tài khoản: SĐT lấy ở ô trên, chỉ cần nhập thêm tên */}
            {!customer && (
              <input className="in" aria-label="Tên khách mới" value={walkInName} onChange={e => setWalkInName(e.target.value)}
                placeholder={foundCustomers && foundCustomers.length === 0 ? 'Chưa có khách này, nhập tên khách mới' : 'Tên khách mới (nếu chưa có tài khoản)'} />
            )}
          </div>

          <div className="td-lines">
            {lines.length === 0 && <Empty text="Bấm dịch vụ bên trái để thêm vào đơn." />}
            {lines.map(l => (
              <div key={l.service.id} className="td-line">
                <div className="td-min">
                  <strong>{l.service.name}</strong>
                  <span className="xs muted" style={{ display: 'block' }}>{vnd(l.service.price)}/{UNIT[l.service.unit]}</span>
                </div>
                <strong className="td-right td-line-total">{vnd(l.service.price * l.quantity)}</strong>
                <button type="button" className="td-del" aria-label={`Bỏ ${l.service.name}`} onClick={() => removeLine(l.service.id)}>
                  <Icon name="trash" size={16} />
                </button>
                <div className="row td-qty-box">
                  <div className="td-qty">
                    <button type="button" aria-label="Giảm" onClick={() => changeQty(l.service, -stepOf(l.service))}>−</button>
                    <input type="number" inputMode="decimal" step={stepOf(l.service)} min="0" className="td-qty-input"
                      value={l.quantity} onChange={e => setExactQty(l.service, e.target.value)} aria-label={`Số lượng ${l.service.name}`} />
                    <span className="xs muted" style={{ width: 24, textAlign: 'left' }}>{UNIT[l.service.unit]}</span>
                    <button type="button" aria-label="Tăng" className="plus" onClick={() => changeQty(l.service, stepOf(l.service))}>+</button>
                  </div>
                  {l.service.unit === 'KG' && [1, 3, 5].map(k => (
                    <button key={k} type="button" className="td-micro-chip" onClick={() => changeQty(l.service, k)}>+{k}kg</button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="col td-sum">
            <input className="in" value={note} onChange={e => setNote(e.target.value)} aria-label="Ghi chú đơn"
              placeholder="Ghi chú tình trạng đồ: vết bẩn, rách nhẹ, phai màu…" />
            {promotions.length > 0 && (
              <select className="in" aria-label="Khuyến mãi" value={promotionId} onChange={e => setPromotionId(e.target.value)}>
                <option value="">Không dùng khuyến mãi</option>
                {promotions.map(p => <option key={p.id} value={p.id}>{p.name} (−{p.discount}%)</option>)}
              </select>
            )}
            {promotion && (
              <p className={'xs ' + (promoOk ? 'ink2' : 'err')}>
                {promoOk ? `Đủ điều kiện giảm ${promotion.discount}%: −${vnd(discount)}` : `Cần tối thiểu ${promotion.kg} kg (đơn hiện có ${totalKg} kg)`}
              </p>
            )}
            <div className="row td-between td-baseline">
              <span className="b">Tạm tính <span className="chip st-pending">Thu khi trả đồ</span></span>
              <strong className="td-total">{vnd(subtotal - discount)}</strong>
            </div>
            <ErrorBox text={error} />
            <button type="button" className="btn btn-action btn-lg btn-wide" disabled={saving} onClick={submit}>
              <Icon name="plus" size={18} stroke={2.4} />
              {saving ? 'Đang tạo đơn…' : 'Tạo đơn'}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
