import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import { PageHeader, Tabs, SearchBox, Loading, Empty, ErrorBox, Stepper, TotalRow, DoneHead, NextSteps } from '../../components/common/ui';
import { api } from '../../services/api';
import { useAuth, useBase } from '../../context/AuthContext';
import { vnd, initials, dateTime, unit, stepOf } from '../../utils/format';
import './TaoDon.css';

// Gói hay gặp ở quầy: tìm dịch vụ có tên chứa `find`, đặt sẵn số lượng
const PRESETS = [
  { find: 'giặt sấy thường', qty: 7, label: 'Giặt sấy 7 kg' },
  { find: 'giặt sấy thường', qty: 10, label: 'Giặt sấy 10 kg' },
  { find: 'chăn', qty: 1, label: 'Chăn mền' },
  { find: 'hấp áo vest', qty: 1, label: 'Hấp vest' }
];

// Nhân viên tạo đơn khi khách mang đồ tới quầy: trái chọn dịch vụ, phải là đơn đang tạo
export default function TaoDon() {
  const { user } = useAuth();
  const [services, setServices] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [category, setCategory] = useState('Tất cả');
  const [serviceSearch, setServiceSearch] = useState('');

  const [lines, setLines] = useState([]);                     // [{ service, quantity }]
  const [phone, setPhone] = useState('');                     // ô tìm khách, cũng là SĐT khách mới
  const [found, setFound] = useState(null);                   // kết quả tìm khách (null = chưa tìm)
  const [customer, setCustomer] = useState(null);             // khách có tài khoản
  const [newName, setNewName] = useState('');                 // tên khách chưa có tài khoản
  const [promotionId, setPromotionId] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState(null);               // đơn vừa tạo

  // Tải dịch vụ đang bán và khuyến mãi còn hạn
  useEffect(() => {
    api.get('/api/services').then(setServices).catch(e => setLoadError(e.message));
    api.get('/api/promotions/active').then(setPromotions).catch(() => {});
  }, []);

  // ----- Các món trong đơn: đặt số lượng (0 = bỏ món) -----
  const qtyOf = (id) => lines.find(l => l.service.id === id)?.quantity || 0;
  const setQty = (service, quantity) => setLines(prev => {
    const rest = prev.filter(l => l.service.id !== service.id);
    if (quantity <= 0) return rest;
    return prev.some(l => l.service.id === service.id)
      ? prev.map(l => (l.service.id === service.id ? { ...l, quantity } : l))
      : [...rest, { service, quantity }];
  });

  // Gói chọn nhanh: chỉ hiện gói tìm được dịch vụ thật
  const presets = PRESETS
    .map(p => ({ ...p, service: services.find(s => s.name.toLowerCase().includes(p.find)) }))
    .filter(p => p.service);

  // ----- Tiền: khuyến mãi chỉ áp khi đủ số kg -----
  const subtotal = lines.reduce((sum, l) => sum + l.service.price * l.quantity, 0);
  const totalKg = lines.filter(l => l.service.unit === 'KG').reduce((sum, l) => sum + l.quantity, 0);
  const promotion = promotions.find(p => String(p.id) === promotionId);
  const promoOk = promotion && totalKg >= (promotion.kg || 0);
  const discount = promoOk ? Math.round(subtotal * promotion.discount / 100) : 0;

  // ----- Khách: tìm theo SĐT / tên -----
  const findCustomer = async (e) => {
    e.preventDefault();
    if (!phone.trim()) return;
    try { setFound(await api.get('/api/customers?keyword=' + encodeURIComponent(phone.trim()))); }
    catch (err) { setError(err.message); }
  };

  // ----- Tạo đơn: POST /api/orders/counter -----
  const submit = async () => {
    setError('');
    if (lines.length === 0) return setError('Chưa chọn dịch vụ nào.');
    if (!customer && (!newName.trim() || !phone.trim())) return setError('Chọn khách hoặc nhập tên + số điện thoại khách mới.');
    setSaving(true);
    try {
      setCreated(await api.post('/api/orders/counter', {
        customerId: customer?.id ?? null,
        customerName: customer ? undefined : newName.trim(),
        customerPhone: customer ? undefined : phone.trim(),
        isPickup: false,
        receivingStaffId: user.id,
        promotionId: promoOk ? Number(promotionId) : null,
        note: note.trim() || null,
        items: lines.map(l => ({ serviceId: l.service.id, quantity: l.quantity }))
      }));
    } catch (e) { setError(e.message); }
    setSaving(false);
  };

  const reset = () => {
    setLines([]); setCustomer(null); setNewName(''); setPhone(''); setFound(null);
    setPromotionId(''); setNote(''); setCreated(null); setError('');
  };

  if (created) return <Created order={created} onNew={reset} />;

  // Lọc dịch vụ theo nhóm và ô tìm
  const categories = ['Tất cả', ...new Set(services.map(s => s.categoryName).filter(Boolean))];
  const shown = services.filter(s => (category === 'Tất cả' || s.categoryName === category)
    && s.name.toLowerCase().includes(serviceSearch.trim().toLowerCase()));

  return (
    <div className="page">
      <PageHeader title="Tạo đơn tại quầy" />
      <div className="td">
        {/* Trái: chọn dịch vụ */}
        <section className="card td-pick">
          <div className="td-pick-head">
            <SearchBox value={serviceSearch} onChange={setServiceSearch} placeholder="Tìm dịch vụ…" style={{ width: 260 }} />
            {presets.map(p => (
              <button key={p.label} type="button" className="chip-quick" onClick={() => setQty(p.service, p.service.unit === 'KG' ? p.qty : 1)}>
                <Icon name="plus" size={14} />{p.label}
              </button>
            ))}
          </div>
          <div className="td-cats">
            <Tabs items={categories.map(c => ({ key: c, label: c }))} value={category} onChange={setCategory} />
          </div>
          <div className="td-tiles">
            <ErrorBox text={loadError} />
            {!loadError && shown.length === 0 && (services.length ? <Empty text="Không tìm thấy dịch vụ nào." /> : <Loading />)}
            {shown.map(s => {
              const qty = qtyOf(s.id);
              return (
                <button key={s.id} type="button" className={'td-tile' + (qty ? ' on' : '')} onClick={() => setQty(s, qty + stepOf(s.unit))} aria-label={`Thêm ${s.name}`}>
                  <img src={s.imageUrl} alt="" />
                  {qty > 0 && <span className="td-badge">{qty}</span>}
                  <span className="xs"><b>{s.name}</b><strong>{vnd(s.price)}/{unit(s.unit)}</strong></span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Phải: khách, các món, ghi chú, tiền; nút Tạo đơn luôn ở đáy */}
        <aside className="card td-side">
          <div className="td-cust-box">
            <form className="row" onSubmit={findCustomer}>
              <SearchBox value={phone} onChange={v => { setPhone(v); setFound(null); }} placeholder="SĐT hoặc tên khách…" inputMode="tel" style={{ flex: 1, minWidth: 0 }} />
              <button type="submit" className="btn btn-secondary">Tìm</button>
            </form>
            {customer ? (
              <div className="td-cust">
                <span className="avatar">{initials(customer.name)}</span>
                <div className="spacer">
                  <strong className="small">{customer.name}</strong>
                  <div className="xs ink2">{customer.phoneNumber}</div>
                </div>
                <button type="button" className="td-del" aria-label="Bỏ chọn khách" onClick={() => setCustomer(null)}><Icon name="x" size={16} /></button>
              </div>
            ) : (
              <>
                {found?.length > 0 && (
                  <div className="col td-found">
                    {found.map(c => (
                      <button key={c.id} type="button" className="td-opt" onClick={() => { setCustomer(c); setFound(null); }}>
                        <strong>{c.name}</strong> <span className="muted">· {c.phoneNumber}</span>
                      </button>
                    ))}
                  </div>
                )}
                {/* Khách chưa có tài khoản: SĐT lấy ở ô tìm, chỉ nhập thêm tên */}
                <input className="in" aria-label="Tên khách mới" value={newName} onChange={e => setNewName(e.target.value)}
                  placeholder={found?.length === 0 ? 'Chưa có khách này, nhập tên khách mới' : 'Tên khách mới (nếu chưa có tài khoản)'} />
              </>
            )}
          </div>

          <div className="td-lines">
            {lines.length === 0 && <Empty text="Bấm dịch vụ bên trái để thêm vào đơn." />}
            {lines.map(({ service: s, quantity }) => (
              <div key={s.id} className="td-line">
                <div>
                  <strong>{s.name}</strong>
                  <span className="xs muted">{vnd(s.price)}/{unit(s.unit)}</span>
                </div>
                <strong>{vnd(s.price * quantity)}</strong>
                <button type="button" className="td-del" aria-label={`Bỏ ${s.name}`} onClick={() => setQty(s, 0)}><Icon name="trash" size={16} /></button>
                <div className="row td-qty">
                  <Stepper typing value={quantity} unit={unit(s.unit)} step={stepOf(s.unit)} min={0} label={`Số lượng ${s.name}`} onChange={v => setQty(s, v)} />
                  {s.unit === 'KG' && [1, 3, 5].map(k => (
                    <button key={k} type="button" className="td-plus" onClick={() => setQty(s, quantity + k)}>+{k}kg</button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="col td-sum">
            <input className="in" value={note} onChange={e => setNote(e.target.value)} aria-label="Ghi chú đơn" placeholder="Ghi chú tình trạng đồ: vết bẩn, rách nhẹ, phai màu…" />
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
            <TotalRow label="Tạm tính" tag="Thu khi trả đồ" amount={subtotal - discount} />
            <ErrorBox text={error} />
            <button type="button" className="btn btn-action btn-lg btn-wide" disabled={saving} onClick={submit}>
              <Icon name="plus" size={18} />{saving ? 'Đang tạo đơn…' : 'Tạo đơn'}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

// Màn đã tạo đơn: trái là thông tin tiếp nhận + bước tiếp theo, phải là món + tiền + nút in
function Created({ order, onNew }) {
  const base = useBase();   // '/admin' hoặc '/employee'
  const info = [['Khách hàng', order.customerName], ['Số điện thoại', order.customerPhone],
    ['Thời gian nhận', dateTime(order.receivedDate)], ['Nhân viên tiếp nhận', order.receivingStaffName]];
  return (
    <div className="page">
      <div className="td">
        <section className="card card-pad col td-receipt">
          <DoneHead title="Đã tiếp nhận đơn" order={order} />
          <dl className="td-info">
            {info.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          {order.note && <p className="small ink2 td-pre">{order.note}</p>}
          <NextSteps steps={[
            { icon: 'scale', title: 'Cân, kiểm đồ, chụp ảnh', sub: 'Ghi tình trạng từng món, chốt giá chính thức',
              side: <Link to={`${base}/kiem-do/${order.id}`} className="btn btn-primary">Kiểm đồ ngay<Icon name="next" size={16} /></Link> },
            { icon: 'washer', title: 'Giặt sấy', sub: 'Xong thì báo "Giặt xong" ở chi tiết đơn' },
            { icon: 'card', title: 'Khách nhận lại đồ, thu tiền', sub: 'Thu một lần lúc trả đồ, thu xong đơn tự hoàn tất' }
          ]} />
        </section>

        <aside className="card card-pad col td-receipt">
          <h2 className="section-title">Đồ trong đơn</h2>
          <div className="col small td-items">
            {order.items.map(i => (
              <div key={i.detailId} className="row">
                <span className="spacer">{i.serviceName} × {i.quantity} {unit(i.unit)}</span>
                <strong>{vnd(i.subtotal)}</strong>
              </div>
            ))}
          </div>
          {order.discountAmount > 0 && (
            <div className="row small"><span className="spacer">Khuyến mãi {order.promotionName}</span><strong>−{vnd(order.discountAmount)}</strong></div>
          )}
          <TotalRow label="Tạm tính" tag="Thu khi trả đồ" amount={order.totalPrice} />
          <div className="col no-print td-foot">
            <button type="button" className="btn btn-primary btn-lg btn-wide" onClick={() => window.print()}><Icon name="printer" size={16} />In phiếu biên nhận</button>
            <div className="row">
              <Link to={`${base}/don-hang/${order.id}`} className="btn spacer">Xem chi tiết đơn</Link>
              <button type="button" className="btn spacer" onClick={onNew}>Tạo đơn mới</button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
