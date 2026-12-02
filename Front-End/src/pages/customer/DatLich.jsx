import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, App, Button, Card, Flex, Input, Segmented, Select, Tag, Typography } from 'antd';
import Icon from '../../components/common/Icon';
import { Loading, ErrorBox, TotalRow, DoneHead, NextSteps, Stepper } from '../../components/common/ui';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { vnd, unit, stepOf, qtyText } from '../../utils/format';
import { AddressModal, OrderLines, SumRow } from './KhachChung';

const { Text } = Typography;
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

// Ô chọn giờ hẹn: gom buổi theo ngày trong một danh sách thả xuống. disabled(dayIdx, session) = buổi không chọn được
function SlotSelect({ label, days, sessions, value, onChange, disabled }) {
  return (
    <Select size="large" aria-label={label} placeholder="Chọn giờ hẹn" style={{ width: '100%' }} popupMatchSelectWidth={false}
      value={value.sessionId != null ? `${value.day}:${value.sessionId}` : undefined}
      onChange={v => { const [d, id] = v.split(':').map(Number); onChange(d, id); }}
      options={days.map(d => ({
        label: `${d.dow} ${d.date}`,
        options: sessions.map(s => ({ value: `${d.i}:${s.id}`, disabled: disabled(d.i, s), label: `${d.dow} ${d.date} · ${s.name} ${hm(s)}`, ses: s.name, time: hm(s) }))
      }))}
      optionRender={o => <Flex justify="space-between" gap={16}>{o.data.ses}<Text type="secondary">{o.data.time}</Text></Flex>} />
  );
}

// Chọn 1 trong 2 cách cho một chiều: shipper tận nhà (value = true) hoặc khách tự làm
function WayPicker({ label, value, onChange, home, self }) {
  return (
    <Segmented block aria-label={label} value={value ? 'home' : 'self'} onChange={v => onChange(v === 'home')} options={[
      { value: 'home', label: home, icon: <Icon name="truck" size={15} /> },
      { value: 'self', label: self, icon: <Icon name="store" size={15} /> }
    ]} />
  );
}

// Màn Đặt lịch: chọn cách gửi đồ, cách nhận lại, địa chỉ, giờ hẹn rồi tạo đơn online từ giỏ
export default function DatLich() {
  const { user } = useAuth();
  const { message, modal } = App.useApp();
  const navigate = useNavigate();
  const draftKey = `kkkt_datlich_draft_${user.id}`;
  const [draftReady, setDraftReady] = useState(false);
  const [cart, setCart] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [areas, setAreas] = useState([]);
  const [sessions, setSessions] = useState([]);   // buổi đang bật (để chọn)
  const [allSes, setAllSes] = useState([]);       // mọi buổi kể cả đang tắt (để đếm khoảng cách)
  const [promos, setPromos] = useState([]);
  const [error, setError] = useState('');

  const [pickup, setPickup] = useState(true);      // true: shipper tới lấy, false: tự mang tới tiệm
  const [delivery, setDelivery] = useState(true);  // true: shipper giao tận nhà, false: tự tới tiệm lấy
  const [addrId, setAddrId] = useState(null);
  const [adding, setAdding] = useState(false);     // hộp thêm địa chỉ đang mở
  const [from, setFrom] = useState({ day: 0, sessionId: null });   // hẹn lấy / mang tới
  const [back, setBack] = useState({ day: 1, sessionId: null });   // hẹn giao lại
  const [promoId, setPromoId] = useState();
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(null);          // đơn vừa tạo

  // Buổi xếp theo giờ: số thứ tự liên tục để đếm khoảng cách giữa buổi lấy và buổi giao.
  // Đếm cả buổi đang tắt: tắt buổi chiều thì lấy sáng vẫn giao được tối cùng ngày
  const slot = (day, sessionId, all = allSes) => day * all.length + all.findIndex(s => s.id === sessionId);
  const tooSoon = (day, s, f = from) => slot(day, s.id) - slot(f.day, f.sessionId) < MIN_GAP;
  // Buổi giao sớm nhất hợp lệ sau buổi lấy f (T22: tối đa hôm nay + 3)
  const hasValidBack = (day, sessionId, list = sessions, all = allSes) => {
    for (let d = day; d <= 3; d++) for (const s of list) if (slot(d, s.id, all) - slot(day, sessionId, all) >= MIN_GAP) return true;
    return false;
  };
  const firstBack = (f, list = sessions, all = allSes) => {
    for (let d = f.day; d <= 3; d++) for (const s of list) if (slot(d, s.id, all) - slot(f.day, f.sessionId, all) >= MIN_GAP) return { day: d, sessionId: s.id };
    return { day: 3, sessionId: null };
  };

  // Tải giỏ, địa chỉ, khu vực, buổi, khuyến mãi; khôi phục lịch/lựa chọn nháp nếu khách vừa bấm "Thêm dịch vụ" quay lại
  useEffect(() => {
    Promise.all([
      api.get(`/api/carts/${user.id}`),
      api.get(`/api/customers/${user.id}/addresses`),
      api.get('/api/delivery-areas?activeOnly=true'),
      api.get('/api/delivery-sessions'),
      api.get('/api/promotions/active')
    ]).then(([c, a, ar, se, p]) => {
      const all = [...se].sort((x, y) => x.startTime.localeCompare(y.startTime));
      se = all.filter(x => x.isActive);
      setCart(c); setAddresses(a); setAreas(ar); setSessions(se); setAllSes(all); setPromos(p);
      const served = a.filter(x => ar.some(z => z.id === x.deliveryAreaId));
      const def = served.find(x => x.isDefault) || served[0];
      let draft = null;
      try { draft = JSON.parse(sessionStorage.getItem(draftKey) || 'null'); } catch { /* bỏ qua */ }

      const nextPickup = typeof draft?.pickup === 'boolean' ? draft.pickup : !!def;
      const nextDelivery = typeof draft?.delivery === 'boolean' ? draft.delivery : !!def;
      const nextAddr = served.find(x => x.id === draft?.addrId)?.id ?? def?.id ?? null;
      setPickup(nextAddr ? nextPickup : false);
      setDelivery(nextAddr ? nextDelivery : false);
      setAddrId(nextAddr);
      if (draft?.promoId && p.some(x => x.id === draft.promoId)) setPromoId(draft.promoId);
      if (typeof draft?.note === 'string') setNote(draft.note);

      const today = se.find(x => !passed(x, 0));
      const defaultFrom = { day: today ? 0 : 1, sessionId: (today || se[0])?.id ?? null };
      const df = draft?.from;
      const dfSes = df && df.day >= 0 && df.day <= 3 ? se.find(x => x.id === df.sessionId) : null;
      const f = dfSes && !passed(dfSes, df.day) ? { day: df.day, sessionId: df.sessionId } : defaultFrom;
      setFrom(f);

      const db = draft?.back;
      const dbSes = db && db.day >= 0 && db.day <= 3 ? se.find(x => x.id === db.sessionId) : null;
      const bValid = dbSes && slot(db.day, db.sessionId, all) - slot(f.day, f.sessionId, all) >= MIN_GAP;
      setBack(bValid ? { day: db.day, sessionId: db.sessionId } : firstBack(f, se, all));
      setDraftReady(true);
    }).catch(e => setError(e.message));
  }, [user.id]);

  // Lưu nháp lựa chọn trên màn Đặt lịch vào sessionStorage để không bị mất khi bấm "Thêm dịch vụ" rồi quay lại
  useEffect(() => {
    if (!draftReady || done) return;
    try {
      sessionStorage.setItem(draftKey, JSON.stringify({ pickup, delivery, addrId, from, back, promoId, note }));
    } catch { /* bỏ qua */ }
  }, [draftReady, done, draftKey, pickup, delivery, addrId, from, back, promoId, note]);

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

  // Tính tiền tạm: dịch vụ + phí ship theo số chiều tận nhà (R4) − ưu đãi (nếu đủ số kg)
  const items = cart.items;
  const atHome = pickup || delivery;
  const turns = (pickup ? 1 : 0) + (delivery ? 1 : 0);
  const addr = atHome ? addresses.find(a => a.id === addrId) : null;
  const area = areas.find(a => a.id === addr?.deliveryAreaId);
  const fee = area ? area.feePerTurn * turns : 0;
  const kg = Math.round(items.filter(l => l.unit === 'KG').reduce((s, l) => s + l.quantity, 0) * 10) / 10;
  const promo = promos.find(p => p.id === promoId);
  const promoOk = promo && kg >= promo.kg;
  const discount = promoOk ? Math.round(cart.total * promo.discount / 100) : 0;
  const grand = cart.total + fee - discount;

  const days = [0, 1, 2, 3].map(dayAt);
  const backDays = days;
  const fromSes = sessions.find(s => s.id === from.sessionId);
  const backSes = sessions.find(s => s.id === back.sessionId);
  const text = (d, s) => s ? `${s.name} ${dayAt(d).date} (${hm(s)})` : '';
  const fromText = text(from.day, fromSes);
  const backText = delivery ? text(back.day, backSes) : 'Tự tới tiệm lấy';
  const placeText = atHome ? (addr ? `${addr.address}${area ? ' · ' + area.name : ''}` : 'Chưa chọn địa chỉ') : 'Tại tiệm, 45 Lê Đức Thọ';
  const backOk = !delivery || (backSes && !tooSoon(back.day, backSes));
  const blockReason = items.length === 0 ? 'Giỏ dịch vụ đang trống'
    : items.some(l => l.isActive === false) ? 'Có dịch vụ tạm ngưng, hãy bỏ ra để đặt'
    : atHome && !area ? 'Chưa có địa chỉ thuộc phường phục vụ'
    : sessions.length === 0 ? 'Hiện không còn buổi giao nhận nào'
    : !fromSes || passed(fromSes, from.day) ? 'Chưa chọn buổi gửi đồ hợp lệ'
    : !backOk ? 'Buổi giao lại quá sát buổi lấy đồ'
    : '';
  const canSubmit = !blockReason && !saving;

  // Đổi số lượng 1 món trong giỏ (0 = xóa món)
  async function setQty(line, quantity) {
    if (quantity === line.quantity) return;
    const url = `/api/carts/${user.id}/items/${line.id}`;
    try {
      if (quantity <= 0) { await api.del(url); setCart(await api.get(`/api/carts/${user.id}`)); }
      else setCart(await api.put(url, { serviceId: line.serviceId, quantity }));
    } catch (e) { message.error(e.message); }
  }

  // Tải lại danh sách phường và buổi khi đặt lỗi (trường hợp Admin vừa tắt phường/buổi lúc trang đang mở)
  const reloadDeliveryOptions = () => Promise.all([
    api.get('/api/delivery-areas?activeOnly=true'),
    api.get('/api/delivery-sessions')
  ]).then(([ar, se]) => {
    const all = [...se].sort((x, y) => x.startTime.localeCompare(y.startTime));
    const activeSe = all.filter(x => x.isActive);
    setAreas(ar); setSessions(activeSe); setAllSes(all);
    setAddrId(curId => {
      const curAddr = addresses.find(a => a.id === curId);
      if (curAddr && ar.some(z => z.id === curAddr.deliveryAreaId)) return curId;
      const served = addresses.filter(x => ar.some(z => z.id === x.deliveryAreaId));
      return (served.find(x => x.isDefault) || served[0])?.id ?? null;
    });
    const nextFrom = activeSe.some(s => s.id === from.sessionId && !passed(s, from.day))
      ? from
      : (() => { const today = activeSe.find(x => !passed(x, 0)); return { day: today ? 0 : 1, sessionId: (today || activeSe[0])?.id ?? null }; })();
    setFrom(nextFrom);
    setBack(curBack => (activeSe.some(s => s.id === curBack.sessionId) ? curBack : firstBack(nextFrom, activeSe, all)));
  }).catch(() => {});

  // Đặt hàng: POST /api/orders (gửi các dòng trong giỏ + giờ hẹn), xong thì xóa giỏ
  async function submit() {
    setSaving(true);
    try {
      const order = await api.post('/api/orders', {
        customerId: user.id,
        isPickup: pickup,
        isDelivery: delivery,
        pickupDate: dayAt(from.day).iso, pickupSessionId: from.sessionId,
        returnDate: delivery ? dayAt(back.day).iso : null, returnSessionId: delivery ? back.sessionId : null,
        receiverName: user.name,
        receiverPhone: user.phoneNumber,
        addressId: atHome ? addr?.id : null,
        receiverStreet: atHome ? addr?.address : null,
        deliveryAreaId: atHome ? addr?.deliveryAreaId : null,
        promotionId: promoId ?? null,
        note: note.trim() || null,
        items: items.map(l => ({ serviceId: l.serviceId, quantity: l.quantity }))
      });
      try { sessionStorage.removeItem(draftKey); } catch { /* bỏ qua */ }
      setDone(order);
    } catch (e) {
      message.error(e.message);
      reloadDeliveryOptions();
    }
    setSaving(false);
  }

  // Hỏi xác nhận trước khi gửi đơn đặt lịch
  function confirmSubmit() {
    if (!canSubmit) return;
    modal.confirm({
      title: 'Xác nhận đặt lịch giặt sấy?',
      content: (
        <Flex vertical gap={4} style={{ marginTop: 8 }}>
          <div><b>Gửi đồ:</b> {pickup ? 'Shipper tới lấy' : 'Tự mang tới'} · {fromText}</div>
          <div><b>Nhận lại:</b> {delivery ? `Shipper giao về · ${backText}` : 'Tự tới tiệm lấy'}</div>
          <div><b>Địa chỉ:</b> {placeText}</div>
          <div><b>Tạm tính:</b> {vnd(grand)} ({items.length} dịch vụ)</div>
        </Flex>
      ),
      okText: 'Xác nhận đặt',
      cancelText: 'Kiểm tra lại',
      onOk: submit
    });
  }

  // Màn đặt thành công: trái là các bước tiếp theo kèm giờ hẹn, phải là món trong đơn + tiền
  if (done) {
    return (
      <div className="kh-main kh-fill">
        <Card className="kh-pane" styles={{ body: { display: 'flex', flexDirection: 'column', gap: 16 } }}>
          <DoneHead title="Đặt lịch thành công" order={done} />
          <NextSteps steps={[
            pickup ? { icon: 'truck', title: 'Shipper tới lấy đồ', sub: 'Shipper gọi trước khi tới', side: fromText }
              : { icon: 'store', title: 'Bạn mang đồ tới tiệm', sub: 'Tiệm ở 45 Lê Đức Thọ, Gò Vấp', side: fromText },
            { icon: 'scale', title: 'Tiệm cân đồ, chụp ảnh, chốt giá', sub: 'Giá chính thức có thể khác giá tạm tính', side: 'Ngay khi nhận đồ' },
            delivery ? { icon: 'truck', title: 'Shipper giao đồ về', sub: 'Trả tiền lúc nhận lại đồ', side: backText }
              : { icon: 'store', title: 'Bạn tới tiệm lấy đồ', sub: 'Trả tiền lúc nhận lại đồ', side: 'Khi tiệm báo đồ xong' }
          ]} />
          {atHome && <SumRow label="Địa chỉ">{placeText}</SumRow>}
        </Card>
        <Card className="kh-pane" title="Đồ trong đơn">
          <Flex vertical gap={16}>
            <OrderLines order={done} />
            <Button type="primary" block onClick={() => navigate('/don-cua-toi')}>Theo dõi đơn</Button>
            <Button block onClick={() => navigate('/')}>Đặt thêm đơn khác</Button>
          </Flex>
        </Card>
      </div>
    );
  }

  const col = { body: { display: 'flex', flexDirection: 'column', gap: 12 } };

  return (
    <div className="kh-main kh-fill">
      {/* Trái: các lựa chọn; phải: giỏ + tiền + nút đặt */}
      <div className="dl-left">
        {/* Mỗi chiều một khung: chọn cách, rồi một ô chọn giờ hẹn (phí giao nhận xem ở Tóm tắt đơn) */}
        <div className="dl-times">
          <Card size="small" title="Gửi đồ" styles={col}>
            <WayPicker label="Cách gửi đồ" value={pickup} onChange={setPickup} home="Shipper tới lấy" self="Tự mang tới" />
            <SlotSelect label={pickup ? 'Giờ shipper tới lấy' : 'Giờ mang đồ tới tiệm'} days={days} sessions={sessions} value={from} onChange={pickFrom}
              disabled={(d, s) => passed(s, d) || (delivery && !hasValidBack(d, s.id))} />
          </Card>
          <Card size="small" title="Nhận lại" styles={col}>
            <WayPicker label="Cách nhận lại" value={delivery} onChange={setDelivery} home="Shipper giao về" self="Tự tới lấy" />
            {delivery
              ? <SlotSelect label="Giờ shipper giao lại" days={backDays} sessions={sessions} value={back} onChange={pickBack} disabled={(d, s) => tooSoon(d, s)} />
              : (
                // Tự tới lấy: ô thông tin cùng cỡ ô chọn giờ (địa chỉ tiệm + cách trả tiền) thay cho câu chữ dài
                <Flex align="center" gap={8} className="dl-self">
                  <Icon name="map" size={16} /><b>45 Lê Đức Thọ, Gò Vấp</b><Tag bordered={false} style={{ marginLeft: 'auto', marginRight: 0 }}>Trả tiền tại quầy</Tag>
                </Flex>
              )}
          </Card>
        </div>

        {/* Địa chỉ (chỉ khi có chiều tận nhà) + ghi chú chung một khung, kéo tới đáy cột; ô ghi chú giãn lấp chỗ trống */}
        <Card size="small" title={atHome ? 'Địa chỉ & ghi chú' : 'Ghi chú'} className="kh-pane dl-note" styles={col}
          extra={atHome && <Button size="small" icon={<Icon name="plus" size={14} />} onClick={() => setAdding(true)}>Địa chỉ khác</Button>}>
          {atHome && (
            <Select size="large" style={{ width: '100%' }} value={addrId ?? undefined} onChange={setAddrId} placeholder="Chọn địa chỉ" aria-label="Địa chỉ"
              notFoundContent="Chưa có địa chỉ, bấm Địa chỉ khác để thêm"
              options={addresses.map(a => {
                const ok = areas.some(x => x.id === a.deliveryAreaId);
                return { value: a.id, disabled: !ok, label: `${a.deliveryAreaName || 'Chưa có khu vực'} · ${ok ? a.address : 'Khu vực chưa phục vụ'}` };
              })} />
          )}
          <Input.TextArea aria-label="Ghi chú cho tiệm / shipper" value={note} onChange={e => setNote(e.target.value)} style={{ flex: 1, minHeight: 64, resize: 'none' }}
            placeholder="Ghi chú cho tiệm / shipper, VD: áo trắng giặt riêng, gọi trước 10 phút…" />
        </Card>
      </div>

      {/* Tóm tắt: đồ trong giỏ, tiền, nút đặt (giờ hẹn và địa chỉ đã thấy ở cột trái) */}
      <Card className="kh-pane" title="Tóm tắt đơn" extra={<Button size="small" icon={<Icon name="plus" size={14} />} onClick={() => navigate('/')}>Thêm dịch vụ</Button>}
        styles={{ body: { display: 'flex', flexDirection: 'column', gap: 10, overflow: 'hidden' } }}>
        {items.length === 0 && <Alert type="warning" showIcon message={<>Giỏ đang trống. <Link to="/">Chọn dịch vụ</Link> trước khi đặt lịch.</>} />}
        {items.length > 0 && (
          <Flex vertical gap={6} style={{ overflowY: 'auto', minHeight: 40, paddingBottom: 10, borderBottom: '1px solid #E2E7EE' }}>
            {/* Sửa số lượng ngay tại đây, không phải quay lại giỏ (giảm về 0 = bỏ món) */}
            {items.map(l => (
              <Flex key={l.id} align="center" gap={8} wrap>
                <Flex align="center" gap={6} wrap style={{ flex: '1 1 120px', minWidth: 0 }}>
                  <Text>{l.serviceName}</Text>
                  {l.isActive === false && <Tag color="warning">Tạm ngưng, bỏ ra để đặt</Tag>}
                </Flex>
                <Stepper typing="blur" min={0} step={stepOf(l.unit)} value={l.quantity} unit={unit(l.unit)} rawUnit={l.unit} label={`Số lượng ${l.serviceName}`} onChange={v => setQty(l, v)} />
                <b style={{ minWidth: 80, textAlign: 'right' }}>{vnd(l.subtotal)}</b>
              </Flex>
            ))}
          </Flex>
        )}
        <SumRow label={'Phí giao nhận' + (turns ? ` (${turns} lượt)` : '')}>{vnd(fee)}</SumRow>
        {promos.length > 0 && (
          <Select allowClear placeholder="Không dùng mã khuyến mãi" aria-label="Mã khuyến mãi" value={promoId} onChange={setPromoId}
            options={promos.map(p => ({ value: p.id, label: p.name }))} />
        )}
        {promo && !promoOk && <Alert type="warning" showIcon message={`Cần từ ${promo.kg} kg (giỏ đang có ${qtyText(kg, 'KG')}). Tiệm sẽ xét lại khi cân đồ thực tế.`} />}
        {promoOk && <SumRow label={`Ưu đãi −${promo.discount}%`}><Text type="success" strong>−{vnd(discount)}</Text></SumRow>}

        {/* Tổng + nút đặt luôn nằm sát đáy khung */}
        <Flex vertical gap={10} style={{ marginTop: 'auto' }}>
          <TotalRow amount={grand} tentative />
          <Button type="primary" size="large" block className="btn-action" icon={<Icon name="clock" size={18} />} disabled={!canSubmit} loading={saving} onClick={confirmSubmit}>
            {saving ? 'Đang đặt lịch…' : blockReason || 'Xác nhận đặt lịch'}
          </Button>
          <Text type="secondary" className="kh-fab-gap" style={{ fontSize: 12 }}>Trả khi nhận đồ: tiền mặt, hoặc quét mã PayOS (tại quầy, của shipper, hoặc tự trả ở Đơn của tôi khi đồ đã xong).</Text>
        </Flex>
      </Card>

      {/* Hộp thêm địa chỉ: thêm xong thì chọn luôn địa chỉ mới */}
      {adding && (
        <AddressModal customerId={user.id} areas={areas} initial={{ deliveryAreaId: areas[0]?.id }} onClose={() => setAdding(false)}
          onSaved={created => { setAddresses([...addresses, created]); setAddrId(created.id); setAdding(false); }} />
      )}
    </div>
  );
}
