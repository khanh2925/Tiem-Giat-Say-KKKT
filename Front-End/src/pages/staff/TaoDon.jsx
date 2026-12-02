import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { App, Avatar, Badge, Button, Card, Descriptions, Flex, Input, List, Segmented, Select, Typography } from 'antd';
import dayjs from 'dayjs';
import Icon from '../../components/common/Icon';
import { PageHeader, Tabs, SearchBox, Loading, Empty, ErrorBox, Stepper, TotalRow, DoneHead, NextSteps, FULL_H, NameAvatar } from '../../components/common/ui';
import { api } from '../../services/api';
import { useAuth, useBase } from '../../context/AuthContext';
import { vnd, dateTime, unit, stepOf, chuanSoLuong, qtyText } from '../../utils/format';
import './NhanVien.css';

// Gói hay gặp ở quầy: tìm dịch vụ có tên chứa `find`, đặt sẵn số lượng
const PRESETS = [
  { find: 'giặt sấy thường', qty: 7, label: 'Giặt sấy 7 kg' },
  { find: 'giặt sấy thường', qty: 10, label: 'Giặt sấy 10 kg' },
  { find: 'chăn', qty: 1, label: 'Chăn mền' },
  { find: 'hấp áo vest', qty: 1, label: 'Hấp vest' }
];

// Giao tận nhà: buổi giao phải cách lúc nhận đồ ít nhất 2 buổi (R5, backend kiểm lại); cho chọn trong 4 ngày tới
const MIN_GAP = 2;
const hhmm = (t) => (t || '').slice(0, 5);
const dayName = (k) => (k === 0 ? 'Hôm nay' : k === 1 ? 'Ngày mai' : dayjs().add(k, 'day').format('DD/MM'));

// Các giờ giao cho khách chọn: "ngày|buổi", buổi quá sớm thì làm mờ
function backSlots(sessions) {
  const all = [...sessions].sort((a, b) => a.startTime.localeCompare(b.startTime));
  const now = dayjs().format('HH:mm');
  const nowIdx = all.filter(s => hhmm(s.startTime) <= now).length - 1;   // buổi đã bắt đầu gần nhất hôm nay
  return [0, 1, 2, 3].flatMap(k => all.filter(s => s.isActive).map(s => ({
    value: `${dayjs().add(k, 'day').format('YYYY-MM-DD')}|${s.id}`,
    label: `${dayName(k)} · ${s.name} ${hhmm(s.startTime)}–${hhmm(s.endTime)}`,
    disabled: k * all.length + all.indexOf(s) - nowIdx < MIN_GAP
  })));
}

// Nhân viên tạo đơn khi khách mang đồ tới quầy: trái chọn dịch vụ, phải là đơn đang tạo
export default function TaoDon() {
  const { user } = useAuth();
  const { modal } = App.useApp();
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
  const [promotionId, setPromotionId] = useState(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState(null);               // đơn vừa tạo
  // Giặt xong giao tận nhà (mặc định khách tự tới quầy lấy)
  const [delivery, setDelivery] = useState(false);
  const [street, setStreet] = useState('');
  const [areaId, setAreaId] = useState(null);
  const [back, setBack] = useState(null);                     // "YYYY-MM-DD|idBuổi"
  const [areas, setAreas] = useState([]);
  const [sessions, setSessions] = useState([]);

  // Tải (và tải lại khi đặt lỗi) danh sách phường đang phục vụ + buổi giao
  const loadDeliveryOptions = () => Promise.all([
    api.get('/api/delivery-areas'),
    api.get('/api/delivery-sessions')
  ]).then(([areaList, sessionList]) => {
    const activeAreas = areaList.filter(a => a.isActive);
    setAreas(activeAreas);
    setSessions(sessionList);
    setAreaId(cur => (cur && activeAreas.some(a => a.id === cur) ? cur : null));
    setBack(cur => {
      if (!cur) return null;
      const sesId = Number(cur.split('|')[1]);
      return sessionList.some(s => s.id === sesId && s.isActive) ? cur : null;
    });
  }).catch(() => {});

  // Tải dịch vụ đang bán, khuyến mãi còn hạn, khu vực + buổi giao
  useEffect(() => {
    api.get('/api/services').then(setServices).catch(e => setLoadError(e.message));
    api.get('/api/promotions/active').then(setPromotions).catch(() => {});
    loadDeliveryOptions();
  }, []);

  // Chọn giao tận nhà cho khách có tài khoản: chỉ điền sẵn địa chỉ thuộc phường còn đang phục vụ (giống DatLich.jsx)
  useEffect(() => {
    if (!delivery || !customer || street) return;
    api.get(`/api/customers/${customer.id}/addresses`).then(list => {
      const served = list.filter(x => areas.some(z => z.id === x.deliveryAreaId));
      const a = served.find(x => x.isDefault) || served[0];
      if (a) { setStreet(a.address); setAreaId(a.deliveryAreaId); }
    }).catch(() => {});
  }, [delivery, customer?.id, areas]);
  const slots = backSlots(sessions);
  const backValue = back || slots.find(s => !s.disabled)?.value;   // mặc định buổi sớm nhất còn giao được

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
  const totalKg = Math.round(lines.filter(l => l.service.unit === 'KG').reduce((sum, l) => sum + l.quantity, 0) * 10) / 10;
  const promotion = promotions.find(p => p.id === promotionId);
  const promoOk = promotion && totalKg >= (promotion.kg || 0);
  const discount = promoOk ? Math.round(subtotal * promotion.discount / 100) : 0;
  const fee = delivery ? areas.find(a => a.id === areaId)?.feePerTurn || 0 : 0;   // giao tận nhà: 1 lượt

  // ----- Khách: tìm theo SĐT / tên -----
  const findCustomer = async () => {
    if (!phone.trim()) return;
    try {
      const list = await api.get('/api/customers?keyword=' + encodeURIComponent(phone.trim()));
      // Gõ đúng SĐT của 1 khách thì chọn luôn, khỏi bấm thêm
      const digits = phone.replace(/\D/g, '');
      const exact = list.filter(c => digits.length >= 9 && (c.phoneNumber || '').replace(/\D/g, '') === digits);
      if (exact.length === 1) { setCustomer(exact[0]); setFound(null); }
      else setFound(list);
    } catch (err) { setError(err.message); }
  };

  // ----- Tạo đơn: POST /api/orders/counter -----
  const submit = async () => {
    setError('');
    if (lines.length === 0) return setError('Chưa chọn dịch vụ nào.');
    if (!customer && (!newName.trim() || !phone.trim())) return setError('Chọn khách hoặc nhập tên + số điện thoại khách mới.');
    if (delivery && (!street.trim() || !areaId || !backValue)) return setError('Giao tận nhà cần số nhà, tên đường, phường và giờ giao.');
    const [returnDate, returnSessionId] = delivery ? backValue.split('|') : [null, null];
    setSaving(true);
    try {
      setCreated(await api.post('/api/orders/counter', {
        customerId: customer?.id ?? null,
        customerName: customer ? undefined : newName.trim(),
        customerPhone: customer ? undefined : phone.trim(),
        isPickup: false,
        isDelivery: delivery,
        receiverName: delivery ? (customer?.name || newName.trim()) : null,
        receiverPhone: delivery ? (customer?.phoneNumber || phone.trim()) : null,
        receiverStreet: delivery ? street.trim() : null,
        deliveryAreaId: delivery ? areaId : null,
        returnDate,
        returnSessionId: returnSessionId ? Number(returnSessionId) : null,
        receivingStaffId: user.id,
        promotionId: promotionId ?? null,
        note: note.trim() || null,
        items: lines.map(l => ({ serviceId: l.service.id, quantity: l.quantity }))
      }));
    } catch (e) {
      setError(e.message);
      loadDeliveryOptions();
    }
    setSaving(false);
  };

  const reset = () => {
    setLines([]); setCustomer(null); setNewName(''); setPhone(''); setFound(null);
    setPromotionId(null); setNote(''); setCreated(null); setError('');
    setDelivery(false); setStreet(''); setAreaId(null); setBack(null);
  };

  // T27: Bấm "Tạo đơn tại quầy" trên menu khi đang ở màn "Đã tiếp nhận đơn" sẽ mở đơn mới
  const { state: navState } = useLocation();
  useEffect(() => {
    if (navState?.resetAt) reset();
  }, [navState?.resetAt]);

  if (created) return <Created order={created} onNew={reset} />;

  // Lọc dịch vụ theo nhóm và ô tìm
  const categories = ['Tất cả', ...new Set(services.map(s => s.categoryName).filter(Boolean))];
  const shown = services.filter(s => (category === 'Tất cả' || s.categoryName === category)
    && s.name.toLowerCase().includes(serviceSearch.trim().toLowerCase()));

  return (
    <div className="page">
      <PageHeader title="Tạo đơn tại quầy" />
      <Flex gap={16} wrap align="stretch" style={{ minHeight: 520 }}>
        {/* Trái: tìm + gói chọn nhanh, nhóm dịch vụ, lưới dịch vụ cuộn trong khung (T26: màn hẹp cao 50vh, cuộn bên trong) */}
        <Card size="small" title="Chọn dịch vụ" className="td-services"
          extra={<Flex gap={6} wrap>{presets.map(p => (
            <Button key={p.label} size="small" icon={<Icon name="plus" size={14} />} onClick={() => setQty(p.service, p.service.unit === 'KG' ? p.qty : 1)}>{p.label}</Button>
          ))}</Flex>}
          style={{ ...fillCard, flex: '1 1 460px', maxHeight: FULL_H }} styles={{ header: { paddingBlock: 8 }, body: { ...fillBody, padding: 0 } }}>
          <div style={{ padding: '10px 12px 0', flex: 'none' }}>
            <SearchBox value={serviceSearch} onChange={setServiceSearch} placeholder="Tìm dịch vụ…" />
          </div>
          <div style={{ overflowX: 'auto', padding: '10px 12px', flex: 'none' }}>
            <Tabs items={categories.map(c => ({ key: c, label: c }))} value={category} onChange={setCategory} />
          </div>
          <div style={{ flex: 1, minHeight: 260, overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', alignContent: 'start', gap: 10, padding: '4px 12px 12px' }}>
            <ErrorBox text={loadError} />
            {!loadError && shown.length === 0 && (services.length ? <Empty text="Không tìm thấy dịch vụ nào." /> : <Loading />)}
            {shown.map(s => {
              const qty = qtyOf(s.id);
              return (
                <Card key={s.id} size="small" hoverable role="button" aria-label={`Thêm ${s.name}`} onClick={() => setQty(s, chuanSoLuong(s.unit, qty + stepOf(s.unit)))}
                  style={qty ? { borderColor: 'var(--brand)', background: '#EEF4FC' } : undefined}>
                  <Flex align="center" gap={10}>
                    <Badge count={qty}><Avatar shape="square" size={44} src={s.imageUrl} icon={<Icon name="shirt" />} /></Badge>
                    <Flex vertical style={{ minWidth: 0, fontSize: 13 }}>
                      <Typography.Text strong>{s.name}</Typography.Text>
                      <Typography.Text type="secondary">{vnd(s.price)}/{unit(s.unit)}</Typography.Text>
                    </Flex>
                  </Flex>
                </Card>
              );
            })}
          </div>
        </Card>

        {/* Phải: khách, các món (cuộn), ghi chú, tiền; nút Tạo đơn luôn ở đáy */}
        <Card size="small" title="Đơn đang tạo" className="td-order" style={{ ...fillCard, flex: '1 1 380px', maxHeight: FULL_H }} styles={{ body: { ...fillBody, padding: 0 } }}>
          <Flex vertical gap={8} style={{ padding: 12, borderBottom: '1px solid #E2E7EE' }}>
            <Input.Search value={phone} onChange={e => { setPhone(e.target.value); setFound(null); }} onSearch={findCustomer}
              enterButton="Tìm" placeholder="SĐT hoặc tên khách…" aria-label="SĐT hoặc tên khách" />
            {customer ? (
              // Đã chọn: khung viền xanh đậm, dấu ✓ và chữ "Khách của đơn" để không lẫn với danh sách kết quả tìm
              <Flex align="center" gap={10} style={{ padding: '8px 10px', borderRadius: 8, background: '#EEF4FC', border: '1.5px solid var(--brand)' }}>
                <NameAvatar name={customer.name} />
                <Flex vertical style={{ flex: 1, minWidth: 0 }}>
                  <Typography.Text type="success" style={{ fontSize: 12 }}><Icon name="check" size={13} /> Khách của đơn</Typography.Text>
                  <b>{customer.name}</b><Typography.Text type="secondary" style={{ fontSize: 12.5 }}>{customer.phoneNumber}</Typography.Text>
                </Flex>
                <Button size="small" onClick={() => setCustomer(null)}>Đổi khách</Button>
              </Flex>
            ) : (
              <>
                {found?.length > 0 && (
                  // Kết quả tìm: mỗi dòng có nút "Chọn" rõ ràng, chưa bấm thì chưa phải khách của đơn
                  <List size="small" bordered header={<Typography.Text type="secondary">Kết quả ({found.length}), bấm "Chọn"</Typography.Text>}
                    dataSource={found} style={{ maxHeight: 168, overflowY: 'auto' }} renderItem={c => (
                    <List.Item className="tao-don-ket-qua" style={{ cursor: 'pointer' }} onClick={() => { setCustomer(c); setFound(null); }}
                      actions={[<Button key="chon" size="small" type="primary" ghost>Chọn</Button>]}>
                      <span><b>{c.name}</b> <Typography.Text type="secondary">· {c.phoneNumber}</Typography.Text></span>
                    </List.Item>
                  )} />
                )}
                {/* Khách chưa có tài khoản: SĐT lấy ở ô tìm, chỉ nhập thêm tên (đang có kết quả thì làm mờ cho đỡ rối) */}
                <Input aria-label="Tên khách mới" maxLength={255} showCount value={newName} onChange={e => setNewName(e.target.value)} disabled={found?.length > 0}
                  placeholder={found?.length === 0 ? 'Chưa có khách này, nhập tên khách mới' : found?.length > 0 ? 'Chọn khách ở trên, hoặc tìm SĐT khác' : 'Tên khách mới (nếu chưa có tài khoản)'} />
              </>
            )}
          </Flex>

          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '0 12px' }}>
            <List dataSource={lines} rowKey={l => l.service.id} locale={{ emptyText: <Empty text="Bấm dịch vụ bên trái để thêm vào đơn." /> }}
              renderItem={({ service: s, quantity }) => (
                <List.Item style={{ display: 'block' }}>
                  <Flex align="center" gap={8}>
                    <Flex vertical style={{ flex: 1, minWidth: 0 }}><b>{s.name}</b><Typography.Text type="secondary" style={{ fontSize: 12.5 }}>{vnd(s.price)}/{unit(s.unit)}</Typography.Text></Flex>
                    <b>{vnd(s.price * quantity)}</b>
                    <Button type="text" danger icon={<Icon name="trash" size={16} />} aria-label={`Bỏ ${s.name}`} onClick={() => setQty(s, 0)} />
                  </Flex>
                  <Flex align="center" gap={6} wrap style={{ marginTop: 6 }}>
                    <Stepper typing="blur" value={quantity} unit={unit(s.unit)} rawUnit={s.unit} step={stepOf(s.unit)} min={0} label={`Số lượng ${s.name}`} onChange={v => setQty(s, v)} />
                    {s.unit === 'KG' && [1, 3, 5].map(k => <Button key={k} size="small" onClick={() => setQty(s, chuanSoLuong('KG', quantity + k))}>+{k}kg</Button>)}
                  </Flex>
                </List.Item>
              )} />
          </div>

          <Flex vertical gap={10} style={{ padding: 12, borderTop: '1px solid #E2E7EE' }}>
            {/* Nhận lại đồ: khách tự tới quầy, hoặc giặt xong shipper giao tận nhà (thêm phí 1 lượt) */}
            <Segmented block value={delivery ? 'home' : 'shop'} onChange={v => setDelivery(v === 'home')} aria-label="Cách nhận lại đồ"
              options={[{ value: 'shop', label: 'Khách tới lấy' }, { value: 'home', label: 'Giao tận nhà' }]} />
            {delivery && <>
              <Flex gap={8}>
                <Input value={street} maxLength={255} showCount onChange={e => setStreet(e.target.value)} aria-label="Địa chỉ giao" placeholder="Số nhà, tên đường" style={{ flex: 1 }} />
                <Select value={areaId} onChange={setAreaId} aria-label="Phường" placeholder="Phường" style={{ width: 170 }} popupMatchSelectWidth={false}
                  options={areas.map(a => ({ value: a.id, label: `${a.name} · ${vnd(a.feePerTurn)}` }))} />
              </Flex>
              <Select value={backValue} onChange={setBack} aria-label="Giờ giao" placeholder="Giờ giao" options={slots} />
            </>}
            <Input value={note} onChange={e => setNote(e.target.value)} aria-label="Ghi chú đơn" placeholder="Ghi chú tình trạng đồ: vết bẩn, rách nhẹ, phai màu…" />
            {promotions.length > 0 && (
              <Select allowClear aria-label="Khuyến mãi" placeholder="Không dùng khuyến mãi" value={promotionId} onChange={v => setPromotionId(v ?? null)}
                options={promotions.map(p => ({ value: p.id, label: `${p.name} (−${p.discount}%)` }))} />
            )}
            {promotion && (
              <Typography.Text type={promoOk ? 'secondary' : 'danger'} style={{ fontSize: 12.5 }}>
                {promoOk ? `Đủ điều kiện giảm ${promotion.discount}%: −${vnd(discount)}` : `Cần tối thiểu ${promotion.kg} kg (đơn hiện có ${qtyText(totalKg, 'KG')})`}
              </Typography.Text>
            )}
            {fee > 0 && <Flex justify="space-between"><Typography.Text type="secondary">Phí giao tận nhà</Typography.Text>{vnd(fee)}</Flex>}
          </Flex>
          <Flex vertical gap={10} className="td-bar" style={{ padding: 12, borderTop: '1px solid #E2E7EE', background: '#fff' }}>
            <TotalRow label="Tạm tính" tag="Thu khi trả đồ" amount={subtotal - discount + fee} />
            <ErrorBox text={error} />
            <Button type="primary" size="large" block className="btn-action" loading={saving} icon={<Icon name="plus" size={18} />} onClick={() => {
              const khach = customer ? `${customer.name} (${customer.phoneNumber})` : `${newName.trim() || 'Khách lẻ'} (${phone.trim() || 'chưa nhập SĐT'})`;
              modal.confirm({
                title: 'Xác nhận tạo đơn tại quầy?',
                content: `Khách: ${khach} · ${lines.length} dịch vụ · Tạm tính ${vnd(subtotal - discount + fee)}.`,
                okText: 'Tạo đơn',
                cancelText: 'Kiểm tra lại',
                onOk: submit
              });
            }}>
              {saving ? 'Đang tạo đơn…' : 'Tạo đơn'}
            </Button>
          </Flex>
        </Card>
      </Flex>
    </div>
  );
}

// Khung cao kéo giãn, thân là cột dọc để phần giữa cuộn
const fillCard = { minWidth: 0, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' };
const fillBody = { flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' };

// Màn đã tạo đơn: trái là thông tin tiếp nhận + bước tiếp theo, phải là món + tiền + nút in
function Created({ order, onNew }) {
  const base = useBase();   // '/admin' hoặc '/employee'
  const navigate = useNavigate();
  const info = [['Khách hàng', order.customerName], ['Số điện thoại', order.customerPhone],
    ['Thời gian nhận', dateTime(order.receivedDate)], ['Nhân viên tiếp nhận', order.receivingStaffName]];
  return (
    <div className="page">
      <Flex gap={20} wrap className="print-stack">
        <Card style={{ flex: '1 1 480px', minWidth: 0 }}>
          <Flex vertical gap={16}>
            <DoneHead title="Đã tiếp nhận đơn" order={order} />
            <Descriptions bordered size="small" column={2} items={info.map(([k, v]) => ({ key: k, label: k, children: v }))} />
            {order.note && <Typography.Paragraph type="secondary" style={{ whiteSpace: 'pre-line', margin: 0 }}>{order.note}</Typography.Paragraph>}
            <NextSteps steps={[
              { icon: 'scale', title: 'Cân, kiểm đồ, chụp ảnh', sub: 'Ghi tình trạng từng món, chốt giá chính thức',
                side: <Button type="primary" className="no-print" icon={<Icon name="next" size={16} />} iconPosition="end" onClick={() => navigate(`${base}/kiem-do/${order.id}`)}>Kiểm đồ ngay</Button> },
              { icon: 'washer', title: 'Giặt sấy', sub: 'Xong thì báo "Giặt xong" ở chi tiết đơn' },
              order.isDelivery
                ? { icon: 'truck', title: 'Shipper giao đồ về, thu tiền', sub: order.receiverStreet, side: `${order.returnSessionName || ''} ${dayjs(order.returnDate).format('DD/MM')}` }
                : { icon: 'card', title: 'Khách nhận lại đồ, thu tiền', sub: 'Thu một lần lúc trả đồ, thu xong đơn tự hoàn tất' }
            ]} />
          </Flex>
        </Card>

        <Card title="Đồ trong đơn" style={{ flex: '0 1 440px', minWidth: 0, display: 'flex', flexDirection: 'column' }} styles={{ body: { flex: 1, display: 'flex', flexDirection: 'column', gap: 10 } }}>
          {order.items.map(i => (
            <Flex key={i.detailId} justify="space-between" gap={10}><span>{i.serviceName} × {qtyText(i.quantity, i.unit)}</span><b>{vnd(i.subtotal)}</b></Flex>
          ))}
          {order.discountAmount > 0 && (
            <Flex justify="space-between" gap={10}><span>Khuyến mãi {order.promotionName}</span><b>−{vnd(order.discountAmount)}</b></Flex>
          )}
          {order.shippingFee > 0 && <Flex justify="space-between" gap={10}><span>Phí giao tận nhà</span><b>{vnd(order.shippingFee)}</b></Flex>}
          <TotalRow label="Tạm tính" tag="Thu khi trả đồ" amount={order.totalPrice} />
          <Flex vertical gap={8} className="no-print" style={{ marginTop: 'auto' }}>
            <Button type="primary" size="large" block icon={<Icon name="printer" size={16} />} onClick={() => window.print()}>In phiếu biên nhận</Button>
            <Flex gap={8}>
              <Button block onClick={() => navigate(`${base}/don-hang/${order.id}`)}>Xem chi tiết đơn</Button>
              <Button block onClick={onNew}>Tạo đơn mới</Button>
            </Flex>
          </Flex>
        </Card>
      </Flex>
    </div>
  );
}
