import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { PageHeader, Modal, Loading, Empty, ErrorBox } from '../../components/common/ui';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { vnd, orderCode } from '../../utils/format';
import { unit, CardTitle, TotalRow } from './KhachChung';

const DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

// 4 ngày tới (hôm nay + 3 ngày) để chọn ngày lấy đồ
const DAYS = [0, 1, 2, 3].map(i => {
  const d = new Date();
  d.setDate(d.getDate() + i);
  return { dow: i === 0 ? 'Hôm nay' : DOW[d.getDay()], date: `${d.getDate()}/${d.getMonth() + 1}` };
});

// Buổi của hôm nay đã bắt đầu thì không đặt được nữa ("08:00" so chuỗi với giờ hiện tại)
const nowHM = () => new Date().toTimeString().slice(0, 5);
const passed = (s, dayIdx) => dayIdx === 0 && s.startTime.slice(0, 5) <= nowHM();

// Tiêu đề bước có số thứ tự
const Step = ({ n, children }) => <><span className="kh-num">{n}</span>{children}</>;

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
  const [newAddr, setNewAddr] = useState(null);  // hộp thêm địa chỉ { address, deliveryAreaId }
  const [addrErr, setAddrErr] = useState('');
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
      // Mặc định: buổi gần nhất còn đặt được (hôm nay hết buổi thì sang mai)
      const today = se.find(x => !passed(x, 0));
      setDay(today ? 0 : 1);
      setSessionId((today || se[0])?.id ?? null);
    }).catch(e => setError(e.message));
  }, [user.id]);

  // Đổi ngày: nếu buổi đang chọn đã qua thì chọn buổi đầu tiên còn đặt được
  const pickDay = (i) => {
    setDay(i);
    const cur = sessions.find(x => x.id === sessionId);
    if (!cur || passed(cur, i)) setSessionId(sessions.find(x => !passed(x, i))?.id ?? null);
  };

  if (error) return <ErrorBox text={error} />;
  if (!cart) return <Loading />;

  // Thêm địa chỉ mới: POST /api/customers/{id}/addresses
  async function addAddress() {
    if (!newAddr.address.trim()) { setAddrErr('Nhập số nhà, tên đường.'); return; }
    try {
      const created = await api.post(`/api/customers/${user.id}/addresses`, { ...newAddr, deliveryAreaId: Number(newAddr.deliveryAreaId) || null });
      setAddresses([...addresses, created]);
      setPlace(created.id);
      setNewAddr(null);
    } catch (err) { setAddrErr(err.message); }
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
  const canSubmit = items.length > 0 && (place === 'STORE' || area) && session && !passed(session, day) && !saving;

  // Đặt hàng: POST /api/orders (gửi các dòng trong giỏ), xong thì xóa giỏ
  async function submit() {
    setSaving(true); setSaveError('');
    // Ghi chú hẹn giờ và thông tin thêm cho tiệm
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
        promotionId: promoOk ? Number(promoId) : null,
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
      <div className="kh-page narrow">
        <PageHeader title={`Đã đặt lịch ${orderCode(done.id)}`} sub="Tiệm đã nhận lịch, shipper sẽ gọi trước khi tới."><StatusChip status={done.status} /></PageHeader>
        <div className="card kh-card">
          <p className="kh-note ok"><Icon name="check" size={18} />Đặt lịch thành công.</p>
          <dl className="kh-dl">
            <div><dt>{place === 'STORE' ? 'Mang đồ tới' : 'Lấy đồ'}</dt><dd>{timeText}</dd></div>
            <div><dt>Địa chỉ</dt><dd>{placeText}</dd></div>
            {done.discountAmount > 0 ? (
              <div><dt>Ưu đãi</dt><dd className="kh-money">{done.promotionName} (−{vnd(done.discountAmount)})</dd></div>
            ) : promo && (
              <div><dt>Ưu đãi</dt><dd className="kh-money">{promo.name} (chưa đủ {promo.kg} kg, tiệm sẽ xét khi cân đồ)</dd></div>
            )}
          </dl>
          <TotalRow label="Tổng, gồm phí giao" amount={done.totalPrice} tentative />
          <div className="row">
            <Link to="/don-cua-toi" className="btn btn-primary spacer">Theo dõi đơn</Link>
            <Link to="/" className="btn">Đặt thêm đơn khác</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="kh-page">
      {/* Cả trang gọn trong 1 màn: trái là 3 lựa chọn, phải là giỏ + tiền + nút đặt */}
      <div className="kh-main dl">
        <section className="card kh-card dl-form">
          {/* Bước 1: địa chỉ lấy & giao, hoặc tự mang tới tiệm */}
          <h2 className="section-title"><Step n={1}>Địa chỉ lấy &amp; giao</Step></h2>
          <div className="dl-opts" role="radiogroup" aria-label="Địa chỉ">
            {addresses.map(a => {
              const ar = areas.find(x => x.id === a.deliveryAreaId);
              return (
                <button key={a.id} type="button" role="radio" aria-checked={place === a.id} disabled={!ar}
                  className={'kh-opt' + (place === a.id ? ' on' : '')} onClick={() => setPlace(a.id)}>
                  <strong>{a.deliveryAreaName || 'Chưa có khu vực'}</strong>
                  <span className="xs ink2 dl-clip">{a.address}</span>
                  <span className="xs kh-money">{ar ? vnd(ar.feePerTurn) + '/lượt' : 'Khu vực chưa phục vụ'}</span>
                </button>
              );
            })}
            <button type="button" role="radio" aria-checked={place === 'STORE'} className={'kh-opt' + (place === 'STORE' ? ' on' : '')} onClick={() => setPlace('STORE')}>
              <strong className="row"><Icon name="store" size={15} />Tự mang tới tiệm</strong>
              <span className="xs ink2 dl-clip">45 Lê Đức Thọ, Gò Vấp</span>
              <span className="xs kh-money">Miễn phí</span>
            </button>
            <button type="button" className="kh-opt add" onClick={() => { setAddrErr(''); setNewAddr({ address: '', deliveryAreaId: areas[0]?.id || '' }); }}>
              <Icon name="plus" size={16} />Địa chỉ khác
            </button>
          </div>

          {/* Bước 2: ngày rồi buổi */}
          <h2 className="section-title dl-sep"><Step n={2}>{place === 'STORE' ? 'Mang đồ tới lúc' : 'Lấy đồ lúc'}</Step></h2>
          <div className="dl-row four">
            {DAYS.map((d, i) => (
              <button key={i} type="button" aria-pressed={day === i} className={'kh-opt center' + (day === i ? ' on' : '')} onClick={() => pickDay(i)}>
                <span className="xs">{d.dow}</span><strong>{d.date}</strong>
              </button>
            ))}
          </div>
          <div className="dl-row">
            {sessions.map(s => (
              <button key={s.id} type="button" aria-pressed={sessionId === s.id} className={'kh-opt center' + (sessionId === s.id ? ' on' : '')}
                disabled={passed(s, day)} title={passed(s, day) ? 'Buổi này đã qua' : undefined} onClick={() => setSessionId(s.id)}>
                <strong>{s.name}</strong><span className="xs">{s.startTime.slice(0, 5)}–{s.endTime.slice(0, 5)}</span>
              </button>
            ))}
          </div>
          <span className="xs muted">Giao lại sớm nhất sau 2 buổi kể từ lúc tiệm nhận đồ.</span>

          {/* Bước 3: ghi chú, 1 dòng là đủ */}
          <label className="field dl-sep"><span className="section-title"><Step n={3}>Ghi chú cho tiệm / shipper</Step></span>
            <input className="in" value={note} onChange={e => setNote(e.target.value)} placeholder="VD: áo trắng giặt riêng, gọi trước 10 phút…" />
          </label>
        </section>

        {/* Tóm tắt: đồ trong giỏ, thời gian, tiền, nút đặt */}
        <aside className="card kh-card kh-aside dl-sum">
          <CardTitle title="Tóm tắt đơn"><Link to="/gio-hang" className="btn btn-sm">Sửa giỏ</Link></CardTitle>
          {items.length === 0 && <><Empty text="Chưa có dịch vụ nào." /><Link to="/" className="btn">Chọn dịch vụ</Link></>}
          {items.length > 0 && (
            <div className="dl-items">
              {items.map(l => (
                <div key={l.id} className="kh-sum"><span>{l.serviceName} × {l.quantity} {unit(l.unit)}</span><span>{vnd(l.subtotal)}</span></div>
              ))}
            </div>
          )}
          <div className="kh-sum"><span>Lúc</span><strong>{timeText}</strong></div>
          <div className="kh-sum"><span>Tại</span><span>{placeText}</span></div>
          <div className="kh-sum"><span>Phí giao nhận</span><span>{vnd(fee)}</span></div>
          {promos.length > 0 && (
            <select className="in" aria-label="Mã khuyến mãi" value={promoId} onChange={e => setPromoId(e.target.value)}>
              <option value="">Không dùng mã khuyến mãi</option>
              {promos.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          )}
          {promo && !promoOk && <p className="kh-note warn">Cần từ {promo.kg} kg (giỏ đang có {kg} kg). Tiệm sẽ xét lại khi cân đồ thực tế.</p>}
          {promoOk && <div className="kh-sum"><span>Ưu đãi −{promo.discount}%</span><span className="kh-money">−{vnd(discount)}</span></div>}
          <TotalRow amount={grand} tentative />
          <ErrorBox text={saveError} />
          <button type="button" className="btn btn-action btn-lg btn-wide" disabled={!canSubmit} onClick={submit}>
            <Icon name="clock" size={18} />
            {saving ? 'Đang đặt lịch…' : 'Xác nhận đặt lịch lấy đồ'}
          </button>
          <p className="xs muted dl-center">Trả tiền một lần khi nhận lại đồ (quét VietQR khi shipper giao).</p>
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
