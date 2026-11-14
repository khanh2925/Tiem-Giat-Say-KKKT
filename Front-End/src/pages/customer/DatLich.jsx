import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { Modal, Loading, ErrorBox } from '../../components/common/ui';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { vnd, orderCode } from '../../utils/format';
import { unit, CardTitle, TotalRow, OrderItems } from './KhachChung';

const DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const MIN_GAP = 2;   // buổi giao cách buổi lấy ít nhất 2 buổi (R5)

// Ngày cách hôm nay i ngày: nhãn hiển thị + "yyyy-mm-dd" gửi backend
const dayAt = (i) => {
  const d = new Date();
  d.setDate(d.getDate() + i);
  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return { i, dow: i === 0 ? 'Hôm nay' : i === 1 ? 'Mai' : DOW[d.getDay()], date: `${d.getDate()}/${d.getMonth() + 1}`, iso };
};

// Buổi của hôm nay đã bắt đầu thì không đặt được nữa ("08:00" so chuỗi với giờ hiện tại)
const nowHM = () => new Date().toTimeString().slice(0, 5);
const passed = (s, dayIdx) => dayIdx === 0 && s.startTime.slice(0, 5) <= nowHM();
const hm = (s) => `${s.startTime.slice(0, 5)}–${s.endTime.slice(0, 5)}`;

// Hàng chọn ngày + buổi. disabled(dayIdx, session) quyết định buổi nào không chọn được
function SlotPicker({ days, sessions, value, onChange, disabled }) {
  return (
    <div className="dl-slot">
      <div className="dl-row four">
        {days.map(d => (
          <button key={d.i} type="button" aria-pressed={value.day === d.i} className={'kh-opt center' + (value.day === d.i ? ' on' : '')}
            disabled={sessions.every(s => disabled(d.i, s))} onClick={() => onChange(d.i)}>
            <span className="xs">{d.dow}</span><strong>{d.date}</strong>
          </button>
        ))}
      </div>
      <div className="dl-row">
        {sessions.map(s => (
          <button key={s.id} type="button" aria-pressed={value.sessionId === s.id} className={'kh-opt center' + (value.sessionId === s.id ? ' on' : '')}
            disabled={disabled(value.day, s)} onClick={() => onChange(value.day, s.id)}>
            <strong>{s.name}</strong><span className="xs">{hm(s)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// Màn Đặt lịch: chọn cách gửi đồ, cách nhận lại, địa chỉ, giờ hẹn rồi tạo đơn online từ giỏ
export default function DatLich() {
  const { user } = useAuth();
  const [cart, setCart] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [areas, setAreas] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [promos, setPromos] = useState([]);
  const [error, setError] = useState('');

  const [pickup, setPickup] = useState(true);      // true: shipper tới lấy, false: tự mang tới tiệm
  const [delivery, setDelivery] = useState(true);  // true: shipper giao tận nhà, false: tự tới tiệm lấy
  const [addrId, setAddrId] = useState(null);
  const [newAddr, setNewAddr] = useState(null);    // hộp thêm địa chỉ { address, deliveryAreaId }
  const [addrErr, setAddrErr] = useState('');
  const [from, setFrom] = useState({ day: 0, sessionId: null });   // hẹn lấy / mang tới
  const [back, setBack] = useState({ day: 1, sessionId: null });   // hẹn giao lại
  const [promoId, setPromoId] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [done, setDone] = useState(null);          // đơn vừa tạo

  // Buổi xếp theo giờ: số thứ tự liên tục để đếm khoảng cách giữa buổi lấy và buổi giao
  const slot = (day, sessionId) => day * sessions.length + sessions.findIndex(s => s.id === sessionId);
  const tooSoon = (day, s, f = from) => slot(day, s.id) - slot(f.day, f.sessionId) < MIN_GAP;
  // Buổi giao sớm nhất hợp lệ sau buổi lấy f
  const firstBack = (f, list = sessions) => {
    for (let d = f.day; d < f.day + 4; d++) for (const s of list) if (d * list.length + list.indexOf(s) - (f.day * list.length + list.findIndex(x => x.id === f.sessionId)) >= MIN_GAP) return { day: d, sessionId: s.id };
    return { day: f.day + 1, sessionId: list[0]?.id };
  };

  // Tải giỏ, địa chỉ, khu vực, buổi, khuyến mãi; chọn sẵn địa chỉ mặc định và buổi gần nhất còn đặt được
  useEffect(() => {
    Promise.all([
      api.get(`/api/carts/${user.id}`),
      api.get(`/api/customers/${user.id}/addresses`),
      api.get('/api/delivery-areas?activeOnly=true'),
      api.get('/api/delivery-sessions?activeOnly=true'),
      api.get('/api/promotions/active')
    ]).then(([c, a, ar, se, p]) => {
      se = [...se].sort((x, y) => x.startTime.localeCompare(y.startTime));
      setCart(c); setAddresses(a); setAreas(ar); setSessions(se); setPromos(p);
      const served = a.filter(x => ar.some(z => z.id === x.deliveryAreaId));
      const def = served.find(x => x.isDefault) || served[0];
      setAddrId(def?.id ?? null);
      if (!def) { setPickup(false); setDelivery(false); }   // chưa có địa chỉ phục vụ: mặc định tự mang tới, tự lấy
      const today = se.find(x => !passed(x, 0));
      const f = { day: today ? 0 : 1, sessionId: (today || se[0])?.id ?? null };
      setFrom(f);
      setBack(firstBack(f, se));
    }).catch(e => setError(e.message));
  }, [user.id]);

  if (error) return <ErrorBox text={error} />;
  if (!cart) return <Loading />;

  // Đổi giờ lấy: buổi đã qua thì chọn buổi kế; giờ giao không còn đủ cách thì đẩy về buổi giao sớm nhất
  const pickFrom = (day, sessionId = from.sessionId) => {
    const cur = sessions.find(x => x.id === sessionId);
    const f = { day, sessionId: cur && !passed(cur, day) ? sessionId : sessions.find(x => !passed(x, day))?.id ?? null };
    setFrom(f);
    if (back.sessionId == null || slot(back.day, back.sessionId) - slot(f.day, f.sessionId) < MIN_GAP) setBack(firstBack(f));
  };
  const pickBack = (day, sessionId = back.sessionId) => {
    const cur = sessions.find(x => x.id === sessionId);
    setBack({ day, sessionId: cur && !tooSoon(day, cur) ? sessionId : sessions.find(x => !tooSoon(day, x))?.id ?? null });
  };

  // Thêm địa chỉ mới: POST /api/customers/{id}/addresses
  async function addAddress() {
    if (!newAddr.address.trim()) { setAddrErr('Nhập số nhà, tên đường.'); return; }
    try {
      const created = await api.post(`/api/customers/${user.id}/addresses`, { ...newAddr, deliveryAreaId: Number(newAddr.deliveryAreaId) || null });
      setAddresses([...addresses, created]);
      setAddrId(created.id);
      setNewAddr(null);
    } catch (err) { setAddrErr(err.message); }
  }

  // Tính tiền tạm: dịch vụ + phí ship theo số chiều tận nhà (R4) − ưu đãi (nếu đủ số kg)
  const items = cart.items;
  const atHome = pickup || delivery;
  const turns = (pickup ? 1 : 0) + (delivery ? 1 : 0);
  const addr = atHome ? addresses.find(a => a.id === addrId) : null;
  const area = areas.find(a => a.id === addr?.deliveryAreaId);
  const fee = area ? area.feePerTurn * turns : 0;
  const kg = items.filter(l => l.unit === 'KG').reduce((s, l) => s + l.quantity, 0);
  const promo = promos.find(p => p.id === Number(promoId));
  const promoOk = promo && kg >= promo.kg;
  const discount = promoOk ? Math.round(cart.total * promo.discount / 100) : 0;
  const grand = cart.total + fee - discount;

  const days = [0, 1, 2, 3].map(dayAt);
  const backDays = [0, 1, 2, 3].map(k => dayAt(from.day + k));
  const fromSes = sessions.find(s => s.id === from.sessionId);
  const backSes = sessions.find(s => s.id === back.sessionId);
  const text = (d, s) => s ? `${s.name} ${dayAt(d).date} (${hm(s)})` : '';
  const fromText = text(from.day, fromSes);
  const backText = delivery ? text(back.day, backSes) : 'Tự tới tiệm lấy';
  const placeText = atHome ? (addr ? `${addr.address}${area ? ' · ' + area.name : ''}` : 'Chưa chọn địa chỉ') : 'Tại tiệm, 45 Lê Đức Thọ';
  const backOk = !delivery || (backSes && !tooSoon(back.day, backSes));
  const canSubmit = items.length > 0 && (!atHome || area) && fromSes && !passed(fromSes, from.day) && backOk && !saving;

  // Đặt hàng: POST /api/orders (gửi các dòng trong giỏ + giờ hẹn), xong thì xóa giỏ
  async function submit() {
    setSaving(true); setSaveError('');
    try {
      const order = await api.post('/api/orders', {
        customerId: user.id,
        isPickup: pickup,
        isDelivery: delivery,
        pickupDate: dayAt(from.day).iso, pickupSessionId: from.sessionId,
        returnDate: delivery ? dayAt(back.day).iso : null, returnSessionId: delivery ? back.sessionId : null,
        receiverName: user.name,
        receiverPhone: user.phoneNumber,
        receiverStreet: atHome ? addr?.address : null,
        deliveryAreaId: atHome ? addr?.deliveryAreaId : null,
        promotionId: promoOk ? Number(promoId) : null,
        note: note.trim() || null,
        items: items.map(l => ({ serviceId: l.serviceId, quantity: l.quantity }))
      });
      await api.del(`/api/carts/${user.id}/items`).catch(() => {});
      setDone(order);
    } catch (e) { setSaveError(e.message); }
    setSaving(false);
  }

  // Màn đặt thành công: trái là các bước tiếp theo kèm giờ hẹn, phải là món trong đơn + tiền
  if (done) {
    const next = [
      [pickup ? 'truck' : 'store', pickup ? 'Shipper tới lấy đồ' : 'Bạn mang đồ tới tiệm', fromText, pickup ? 'Shipper gọi trước khi tới' : 'Tiệm ở 45 Lê Đức Thọ, Gò Vấp'],
      ['scale', 'Tiệm cân đồ, chụp ảnh, chốt giá', 'Ngay khi nhận đồ', 'Giá chính thức có thể khác giá tạm tính'],
      [delivery ? 'truck' : 'store', delivery ? 'Shipper giao đồ về' : 'Bạn tới tiệm lấy đồ', delivery ? backText : 'Khi tiệm báo đồ xong', 'Trả tiền lúc nhận lại đồ']
    ];
    return (
      <div className="kh-main dl">
        <section className="card kh-card">
          <div className="dl-ok">
            <span className="dl-ok-icon"><Icon name="check" size={28} /></span>
            <div>
              <h2>Đặt lịch thành công</h2>
              <div className="row"><span className="kh-id">{orderCode(done.id)}</span><StatusChip status={done.status} /></div>
            </div>
          </div>
          <ol className="dl-next">
            {next.map(([icon, title, when, sub]) => (
              <li key={title}>
                <span className="dl-next-icon"><Icon name={icon} size={18} /></span>
                <div><strong>{title}</strong><span className="small ink2">{sub}</span></div>
                <strong className="dl-right">{when}</strong>
              </li>
            ))}
          </ol>
          {atHome && <div className="kh-sum"><span>Địa chỉ</span><span>{placeText}</span></div>}
        </section>
        <OrderItems order={done} title="Đồ trong đơn">
          <Link to="/don-cua-toi" className="btn btn-primary btn-wide">Theo dõi đơn</Link>
          <Link to="/" className="btn btn-wide">Đặt thêm đơn khác</Link>
        </OrderItems>
      </div>
    );
  }

  // Một nút lựa chọn 2 phương án (gửi đồ / nhận lại)
  const Choice = ({ on, onClick, icon, title, sub }) => (
    <button type="button" role="radio" aria-checked={on} className={'kh-opt' + (on ? ' on' : '')} onClick={onClick}>
      <strong className="row"><Icon name={icon} size={15} />{title}</strong>
      <span className="xs ink2">{sub}</span>
    </button>
  );
  const fee1 = area ? vnd(area.feePerTurn) + '/lượt' : 'Tính theo phường';

  return (
    <div className="kh-page">
      {/* Trái: các lựa chọn; phải: giỏ + tiền + nút đặt */}
      <div className="kh-main dl">
        <section className="card kh-card dl-form">
          {/* Mỗi chiều một cột: chọn cách rồi chọn giờ ngay bên dưới */}
          <div className="dl-times">
            <div>
              <h2 className="section-title">Gửi đồ</h2>
              <div className="dl-opts two" role="radiogroup" aria-label="Cách gửi đồ">
                <Choice on={pickup} onClick={() => setPickup(true)} icon="truck" title="Shipper tới lấy" sub={fee1} />
                <Choice on={!pickup} onClick={() => setPickup(false)} icon="store" title="Tự mang tới" sub="Miễn phí" />
              </div>
              <span className="xs muted">{pickup ? 'Shipper tới lấy lúc' : 'Mang đồ tới tiệm lúc'}</span>
              <SlotPicker days={days} sessions={sessions} value={from} onChange={pickFrom} disabled={passed} />
            </div>
            <div>
              <h2 className="section-title">Nhận lại</h2>
              <div className="dl-opts two" role="radiogroup" aria-label="Cách nhận lại">
                <Choice on={delivery} onClick={() => setDelivery(true)} icon="truck" title="Shipper giao về" sub={fee1} />
                <Choice on={!delivery} onClick={() => setDelivery(false)} icon="store" title="Tự tới lấy" sub="Miễn phí" />
              </div>
              {delivery ? <>
                <span className="xs muted">Shipper giao lại lúc, cách buổi {pickup ? 'lấy' : 'mang tới'} ít nhất {MIN_GAP} buổi</span>
                <SlotPicker days={backDays} sessions={sessions} value={back} onChange={pickBack} disabled={(d, s) => tooSoon(d, s)} />
              </> : <p className="xs muted">Đồ giặt xong, bạn tới tiệm 45 Lê Đức Thọ lấy và trả tiền tại quầy.</p>}
            </div>
          </div>

          {/* Địa chỉ: chỉ khi có chiều tận nhà */}
          {atHome && <>
            <h2 className="section-title dl-sep">Địa chỉ {pickup && delivery ? 'lấy & giao' : pickup ? 'lấy đồ' : 'giao đồ'}</h2>
            <div className="dl-opts" role="radiogroup" aria-label="Địa chỉ">
              {addresses.map(a => {
                const ar = areas.find(x => x.id === a.deliveryAreaId);
                return (
                  <button key={a.id} type="button" role="radio" aria-checked={addrId === a.id} disabled={!ar}
                    className={'kh-opt' + (addrId === a.id ? ' on' : '')} onClick={() => setAddrId(a.id)}>
                    <strong>{a.deliveryAreaName || 'Chưa có khu vực'}</strong>
                    <span className="xs ink2 dl-clip">{ar ? a.address : 'Khu vực chưa phục vụ'}</span>
                  </button>
                );
              })}
              <button type="button" className="kh-opt add" onClick={() => { setAddrErr(''); setNewAddr({ address: '', deliveryAreaId: areas[0]?.id || '' }); }}>
                <Icon name="plus" size={16} />Địa chỉ khác
              </button>
            </div>
          </>}

          {/* Ghi chú, 1 dòng là đủ */}
          <textarea className="in dl-note" aria-label="Ghi chú cho tiệm / shipper" value={note} onChange={e => setNote(e.target.value)}
            placeholder="Ghi chú cho tiệm / shipper, VD: áo trắng giặt riêng, gọi trước 10 phút…" />
        </section>

        {/* Tóm tắt: đồ trong giỏ, tiền, nút đặt (giờ hẹn và địa chỉ đã thấy ở khung trái) */}
        <aside className="card kh-card kh-aside dl-sum">
          <CardTitle title="Tóm tắt đơn"><Link to="/gio-hang" className="btn btn-sm">Sửa giỏ</Link></CardTitle>
          {items.length === 0 && <p className="kh-note warn">Giỏ đang trống. <Link to="/">Chọn dịch vụ</Link> trước khi đặt lịch.</p>}
          {items.length > 0 && (
            <div className="dl-items">
              {items.map(l => (
                <div key={l.id} className="kh-sum"><span>{l.serviceName} × {l.quantity} {unit(l.unit)}</span><span>{vnd(l.subtotal)}</span></div>
              ))}
            </div>
          )}
          <div className="kh-sum"><span>Phí giao nhận{turns ? ` (${turns} lượt)` : ''}</span><span>{vnd(fee)}</span></div>
          {promos.length > 0 && (
            <select className="in" aria-label="Mã khuyến mãi" value={promoId} onChange={e => setPromoId(e.target.value)}>
              <option value="">Không dùng mã khuyến mãi</option>
              {promos.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          )}
          {promo && !promoOk && <p className="kh-note warn">Cần từ {promo.kg} kg (giỏ đang có {kg} kg). Tiệm sẽ xét lại khi cân đồ thực tế.</p>}
          {promoOk && <div className="kh-sum"><span>Ưu đãi −{promo.discount}%</span><span className="kh-money">−{vnd(discount)}</span></div>}
          {/* Tổng + nút đặt luôn nằm sát đáy khung */}
          <div className="dl-foot">
          <TotalRow amount={grand} tentative />
          <ErrorBox text={saveError} />
          <button type="button" className="btn btn-action btn-lg btn-wide" disabled={!canSubmit} onClick={submit}>
            <Icon name="clock" size={18} />
            {saving ? 'Đang đặt lịch…' : 'Xác nhận đặt lịch'}
          </button>
          <p className="xs muted dl-center">{delivery ? 'Trả tiền khi nhận đồ, chuyển khoản cho shipper.' : 'Trả tiền khi nhận đồ tại quầy.'}</p>
          </div>
        </aside>
      </div>

      {/* Hộp thêm địa chỉ */}
      {newAddr && (
        <Modal title="Thêm địa chỉ" onClose={() => setNewAddr(null)} footer={<>
          <button className="btn" onClick={() => setNewAddr(null)}>Hủy</button>
          <button className="btn btn-primary" onClick={addAddress}>Lưu</button>
        </>}>
          <label className="field"><span className="lbl">Khu vực</span>
            <select className="in" value={newAddr.deliveryAreaId} onChange={e => setNewAddr({ ...newAddr, deliveryAreaId: e.target.value })}>
              {areas.map(a => <option key={a.id} value={a.id}>{a.name} · {vnd(a.feePerTurn)}/lượt</option>)}
            </select>
          </label>
          <label className="field"><span className="lbl">Số nhà, đường</span>
            <input className="in" value={newAddr.address} onChange={e => { setNewAddr({ ...newAddr, address: e.target.value }); setAddrErr(''); }} placeholder="VD: 12 Nguyễn Văn Lượng" />
          </label>
          <ErrorBox text={addrErr} />
        </Modal>
      )}
    </div>
  );
}
