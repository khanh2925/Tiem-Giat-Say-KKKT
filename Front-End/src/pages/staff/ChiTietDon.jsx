import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Alert, App, Avatar, Button, Card, Descriptions, Flex, Image, Input, List, Modal, Popconfirm, Radio, Steps, Tag, Typography, Upload } from 'antd';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import OrderTimeline from '../../components/common/OrderTimeline';
import { PageHeader, Loading, ErrorBox, TotalRow, FULL_H } from '../../components/common/ui';
import { api } from '../../services/api';
import { ORDER_STATUS } from '../../constants/status';
import { vnd, orderCode, dateTime, shipText, slotText, qtyText } from '../../utils/format';
import { isPayOSMethod, isVNPayMethod, parseGatewayReturn } from '../../utils/payment';
import { readPhoto } from '../../utils/image';
import { inHoaDon } from '../../utils/hoaDon';
import { useBase } from '../../context/AuthContext';

// Các bước tiến trình, mỗi bước gồm các trạng thái thuộc về nó (đơn gửi tại quầy không có bước Giao hàng)
const STEPS = [
  { label: 'Tiếp nhận', statuses: ['PENDING', 'PENDING_PAYMENT'] },
  { label: 'Giặt sấy', statuses: ['PROCESSING'] },
  { label: 'Chờ trả', statuses: ['READY_FOR_PICKUP'] },
  { label: 'Giao hàng', statuses: ['DELIVERING', 'FAILED'], ship: true },
  // Đơn cũ đã giao mà chưa thu tiền (SHIPPED) còn bước "Thu tiền"
  { label: 'Hoàn tất', statuses: ['SHIPPED', 'COMPLETED'] }
];

// Việc tiếp theo của đơn: text = hướng dẫn; to + label = nút chuyển sang bước sau.
// Bước do việc khác tự chuyển (shipper lấy/giao, thu tiền) thì chỉ có hướng dẫn, không có nút.
// Khách trả tiền khi nhận lại đồ, tại quầy hoặc qua shipper.
function nextStep(o, paid) {
  switch (o.status) {
    case 'PENDING': return o.isPickup
      ? {
        text: 'Chờ shipper lấy đồ về tiệm. Khách tự mang đồ tới thì bấm nút bên cạnh: lượt shipper lấy được đóng, đơn trừ phí chiều lấy.', label: 'Khách tự mang tới', to: 'PENDING_PAYMENT', soft: true,
        ask: 'Khách tự mang đồ tới tiệm? Lượt shipper lấy sẽ được đóng và đơn trừ phí chiều lấy.'
      }
      : { text: 'Khách mang đồ tới thì nhận đồ rồi cân, kiểm.', label: 'Đã nhận đồ', to: 'PENDING_PAYMENT' };
    case 'PENDING_PAYMENT': return { text: 'Cân thực tế, ghi tình trạng, chụp ảnh rồi chốt giá ở màn Kiểm đồ.', label: 'Kiểm đồ', go: 'kiem-do' };
    case 'PROCESSING': return { text: 'Giặt sấy xong thì báo để trả đồ.', label: 'Giặt xong', to: 'READY_FOR_PICKUP' };
    case 'READY_FOR_PICKUP':
      if (o.isDelivery && o.receiverStreet) return { text: 'Chờ shipper nhận chuyến giao' + (o.returnDate ? ` (khách hẹn ${slotText(o.returnDate, o.returnSessionName)})` : '') + '. Khách tới quầy lấy thì thu tiền ở khung Tiền: đơn thôi giao tận nhà và trừ phí chiều giao.' };
      return paid ? { text: 'Đã thu tiền, trả đồ cho khách.', label: 'Khách đã nhận đồ', to: 'COMPLETED' }
        : { text: 'Khách tới lấy thì thu tiền ở khung Tiền, thu xong đơn tự hoàn tất.' };
    case 'DELIVERING': return { text: 'Shipper đang giao và sẽ xác nhận giao thành công sau khi đã thu đủ tiền.' };
    case 'SHIPPED': return paid ? { text: 'Đã giao và đã thu tiền.', label: 'Hoàn tất', to: 'COMPLETED' }
      : { text: 'Đã giao nhưng chưa thu tiền. Thu tiền mặt hoặc cho khách quét PayOS ở khung Tiền, đơn tự hoàn tất.' };
    case 'FAILED': return { text: 'Giao chưa được, hẹn khách buổi giao sau.', label: 'Hẹn giao lại', to: 'READY_FOR_PICKUP' };
    default: return null;
  }
}

// Khung cao kéo giãn, thân cuộn bên trong
const fill = { style: { flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }, styles: { body: { flex: 1, minHeight: 0, overflowY: 'auto' } } };

export default function ChiTietDon() {
  const base = useBase();   // '/admin' hoặc '/employee'
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { message, modal } = App.useApp();
  const [order, setOrder] = useState(null);
  const [busy, setBusy] = useState(false);
  const [gatewayLoading, setGatewayLoading] = useState(false);
  const [payment, setPayment] = useState(null);
  const [services, setServices] = useState([]);
  const [methods, setMethods] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [photo, setPhoto] = useState(null);         // ảnh đóng gói vừa chụp, chưa lưu: { src, note }
  const [pay, setPay] = useState({ methodId: null, transactionId: '' });

  // Tải đơn + thanh toán (chưa thanh toán thì backend trả 404 → coi như null)
  const load = () => Promise.all([
    api.get(`/api/orders/${id}`).then(setOrder),
    api.get(`/api/payments/order/${id}`).then(setPayment).catch(() => setPayment(null))
  ]).catch(e => { setLoadError(e.message); return false; });
  useEffect(() => {
    load();
    api.get('/api/services').then(setServices).catch(() => { });
    api.get('/api/payment-methods').then(list => setMethods(list.filter(m => m.isActive))).catch(() => { });
  }, [id]);

  // T19: Xử lý kết quả cổng thanh toán quay về — kiểm tra trạng thái thật từ API
  useEffect(() => {
    const res = parseGatewayReturn(searchParams);
    if (!res) return;
    setSearchParams({}, { replace: true });
    api.get(`/api/payments/order/${id}`)
      .then(p => {
        setPayment(p);
        if (p?.status === 'SUCCESS') { message.success(`Thanh toán ${p.paymentMethodName || res.gateway} thành công`); load(); }
        else message.error(`Giao dịch ${res.gateway} chưa hoàn tất`);
      })
      .catch(() => message.error(`Giao dịch ${res.gateway} chưa hoàn tất hoặc đã bị huỷ`));
  }, [searchParams]);

  // Gọi 1 API thay đổi đơn, xong thì tải lại; lỗi nghiệp vụ hiện thông báo
  const run = async (call, okText) => {
    if (busy) return false;
    setBusy(true);
    try {
      await call();
      load();
      if (okText) message.success(okText);
      return true;
    } catch (e) {
      message.error(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (loadError) return <div className="page"><ErrorBox text={loadError} /></div>;
  if (!order) return <div className="page"><Loading /></div>;

  const editable = ['PENDING', 'PENDING_PAYMENT'].includes(order.status) && !payment;
  const canPack = order.status === 'READY_FOR_PICKUP';   // giặt xong, chờ trả: chụp ảnh đóng gói
  const steps = STEPS.filter(s => order.isDelivery || !s.ship);
  const stepIndex = steps.findIndex(s => s.statuses.includes(order.status));
  const next = nextStep(order, !!payment);
  const goTo = (status) => run(() => api.put(`/api/orders/${id}/status?status=${status}`), `Đã chuyển: ${ORDER_STATUS[status].label}`);
  const itemsTotal = order.items.reduce((sum, i) => sum + i.subtotal, 0);

  // Chụp/chọn ảnh đóng gói -> hộp xem trước + ghi chú. Trả false để Upload không tự gửi
  const pickPacked = (file) => { readPhoto(file).then(src => setPhoto({ src, note: '' })).catch(() => message.error('Không đọc được ảnh này.')); return false; };

  const shipHome = order.isDelivery && order.receiverStreet;
  const canPay = ['READY_FOR_PICKUP', 'SHIPPED', 'FAILED'].includes(order.status) && !payment;
  // Đơn hẹn giao tận nhà mà khách tới quầy lấy: backend bỏ chiều giao, trừ phí chiều đó rồi mới thu (cả Tiền mặt và PayOS)
  const atCounter = shipHome && (order.status === 'READY_FOR_PICKUP' || order.status === 'FAILED');
  const payMethods = methods;
  const chosenMethod = payMethods.find(m => m.id === pay.methodId);
  const isPayOS = isPayOSMethod(chosenMethod);
  const isVNPay = isVNPayMethod(chosenMethod);
  const payAmount = order.totalPrice - (atCounter ? order.shippingFee / (order.isPickup ? 2 : 1) : 0);
  const doPay = () => run(() => api.post('/api/payments', { orderId: order.id, paymentMethodId: pay.methodId, transactionId: null }), 'Đã thu tiền, đơn hoàn tất');
  const payWithGateway = async (endpoint, counterDrop = false) => {
    if (gatewayLoading) return;
    setGatewayLoading(true);
    try {
      const res = await api.post(endpoint, { orderId: order.id, returnPath: `${base}/don-hang/${order.id}`, atCounter: counterDrop });
      window.location.href = res.paymentUrl;
    } catch (e) {
      message.error(e.message);
      setGatewayLoading(false);
    }
  };
  const confirmPay = () => {
    if (!pay.methodId) return message.error('Chọn phương thức thanh toán');
    if (isPayOS) {
      if (atCounter) {
        return modal.confirm({
          title: 'Khách tới quầy lấy đồ?',
          content: `Đơn sẽ thôi giao tận nhà, trừ phí chiều giao và mở cổng PayOS thu ${vnd(payAmount)}.`,
          okText: 'Mở PayOS', cancelText: 'Hủy',
          onOk: () => payWithGateway('/api/payment/payos/create', true)
        });
      }
      return modal.confirm({
        title: 'Xác nhận thanh toán PayOS?',
        content: `Mở cổng VietQR PayOS để thu ${vnd(order.totalPrice)}.`,
        okText: 'Mở PayOS', cancelText: 'Hủy',
        onOk: () => payWithGateway('/api/payment/payos/create', false)
      });
    }
    if (isVNPay) return payWithGateway('/api/payment/create', false);
    if (!atCounter) {
      return modal.confirm({
        title: 'Xác nhận thu tiền mặt?',
        content: `Thu ${vnd(payAmount)} bằng Tiền mặt và hoàn tất đơn.`,
        okText: 'Thu tiền', cancelText: 'Hủy',
        onOk: doPay
      });
    }
    modal.confirm({ title: 'Khách tới quầy lấy đồ?', content: `Đơn sẽ thôi giao tận nhà, trừ phí chiều giao, thu ${vnd(payAmount)}.`, okText: 'Thu tiền', cancelText: 'Hủy', onOk: doPay });
  };

  const meta = [shipText(order),
  order.pickupDate && !order.receivedDate && `Hẹn ${order.isPickup ? 'lấy' : 'mang tới'} ${slotText(order.pickupDate, order.pickupSessionName)}`,
  order.returnDate && !order.returnedDate && `Hẹn giao ${slotText(order.returnDate, order.returnSessionName)}`,
  order.receivedDate && `Nhận ${dateTime(order.receivedDate)}`,
  order.returnedDate && `Trả ${dateTime(order.returnedDate)}`].filter(Boolean).join(' · ');

  // Nút sang bước kế (bước cần hỏi lại thì bọc Popconfirm)
  // Bước kiểm đồ dùng chung một màn Kiểm đồ (như khi bấm "Kiểm đồ ngay" lúc tạo đơn)
  const nextBtn = (next?.to || next?.go) && (
    <Button type={next.soft ? 'default' : 'primary'} loading={busy} icon={<Icon name="next" size={16} />} iconPosition="end"
      onClick={next.ask ? undefined : next.go ? () => navigate(`${base}/${next.go}/${id}`) : () => goTo(next.to)}>{next.label}</Button>
  );

  return (
    <div className="page">
      <PageHeader title={<Flex align="center" gap={6}>
        <Button type="text" icon={<Icon name="back" size={18} />} aria-label="Về danh sách đơn" title="Về danh sách đơn" onClick={() => navigate(base + '/don-hang')} />
        Đơn {orderCode(order.id)}
      </Flex>}
        sub={<><StatusChip status={order.status} />{order.failedReturns >= 2 && <Tag color="warning">Giao hụt 2 lần · gọi khách tới lấy</Tag>}{order.overdue && <Tag color="error">Quá hạn giữ đồ · {order.waitingDays} ngày</Tag>}{payment && <Tag color="success">Đã thu tiền</Tag>}{meta}</>} onRefresh={load} />

      <Flex vertical gap={14} style={{ height: FULL_H, minHeight: 520 }}>
        {/* Tiến trình + việc tiếp theo: làm xong bước này mới sang bước sau */}
        <Card size="small" style={{ flex: 'none' }}>
          <Steps size="small" current={stepIndex} status={order.status === 'COMPLETED' ? 'finish' : 'process'}
            items={steps.map((s, i) => ({ title: order.status === 'SHIPPED' && i === stepIndex ? 'Thu tiền' : s.label }))} />
          {next && (
            <Flex align="center" gap={10} wrap style={{ marginTop: 12 }}>
              <Typography.Text style={{ flex: 1, minWidth: 240 }}><b>Tiếp theo:</b> {next.text}</Typography.Text>
              {editable && (
                <Popconfirm title="Hủy đơn này?" description="Đơn hủy không làm tiếp được." okText="Hủy đơn" cancelText="Không" okButtonProps={{ danger: true }} onConfirm={() => goTo('CANCELLED')}>
                  <Button danger>Hủy đơn</Button>
                </Popconfirm>
              )}
              {next.ask ? <Popconfirm title={next.ask} styles={{ root: { maxWidth: 340 } }} okText="Đồng ý" cancelText="Hủy" onConfirm={() => goTo(next.to)}>{nextBtn}</Popconfirm> : nextBtn}
            </Flex>
          )}
        </Card>

        <Flex gap={14} wrap style={{ flex: 1, minHeight: 0 }}>
          {/* Trái: đồ trong đơn (cuộn), ảnh tiếp nhận, nhật ký */}
          <Flex vertical gap={14} style={{ flex: '3 1 480px', minWidth: 0, height: '100%' }}>
            {/* Chi tiết đơn chỉ để xem: cân, ghi tình trạng, chụp ảnh, thêm dịch vụ đều làm ở màn Kiểm đồ */}
            <Card size="small" title="Đồ trong đơn" {...fill}>
              <List dataSource={order.items} rowKey="detailId" renderItem={item => (
                <List.Item actions={[
                  <b key="q">{qtyText(item.quantity, item.unit)}</b>,
                  <b key="t" style={{ display: 'inline-block', minWidth: 90, textAlign: 'right' }}>{vnd(item.subtotal)}</b>
                ]}>
                  <List.Item.Meta avatar={<Avatar shape="square" size={44} src={services.find(s => s.id === item.serviceId)?.imageUrl} icon={<Icon name="shirt" />} />}
                    title={item.serviceName} description={item.itemCondition} />
                </List.Item>
              )} />
            </Card>

            {/* Ảnh: tiếp nhận (chụp lúc kiểm đồ, đã chốt) + đóng gói (chụp khi giặt xong, chờ trả) */}
            {(order.images.length > 0 || canPack) && <Card size="small" title={`Ảnh (${order.images.length})`} style={{ flex: 'none' }}
              extra={canPack && <Upload accept="image/*" capture="environment" showUploadList={false} beforeUpload={pickPacked}>
                <Button size="small" icon={<Icon name="camera" size={14} />}>Chụp ảnh đóng gói</Button>
              </Upload>}>
              {order.images.length === 0 ? <Typography.Text type="secondary">Chưa có ảnh nào.</Typography.Text> : (
                <Flex gap={10} style={{ overflowX: 'auto' }}>
                  {order.images.map(img => (
                    <Flex key={img.id} align="center" gap={8} style={{ flex: 'none', width: 230, padding: 6, border: '1px solid #E2E7EE', borderRadius: 8 }}>
                      <Image src={img.imgUrl} alt={img.note || 'Ảnh đơn'} width={48} height={48} style={{ objectFit: 'cover', borderRadius: 6 }} />
                      <Flex vertical style={{ flex: 1, minWidth: 0 }}>
                        <Typography.Text style={{ fontSize: 12.5 }}>{img.stage === 'PACKED' ? 'Đóng gói' : 'Tiếp nhận'}</Typography.Text>
                        <Typography.Text type="secondary" ellipsis style={{ fontSize: 12.5 }}>{img.note || 'Không ghi chú'}</Typography.Text>
                      </Flex>
                      {canPack && img.stage === 'PACKED' && (
                        <Popconfirm title="Xóa ảnh này?" okText="Xóa" cancelText="Hủy" okButtonProps={{ danger: true }} onConfirm={() => run(() => api.del(`/api/orders/${id}/images/${img.id}`), 'Đã xóa ảnh')}>
                          <Button size="small" type="text" danger icon={<Icon name="x" size={14} />} aria-label="Xóa ảnh" />
                        </Popconfirm>
                      )}
                    </Flex>
                  ))}
                </Flex>
              )}
            </Card>}

            {/* Nhật ký đơn: đọc từ MongoDB, mỗi lần đơn tải lại thì tải lại; cuộn trong khung */}
            <Card size="small" title="Nhật ký đơn" style={{ flex: 'none' }} styles={{ body: { maxHeight: 150, overflowY: 'auto', paddingBlock: 4 } }}>
              <OrderTimeline orderId={order.id} reloadKey={order} />
            </Card>
          </Flex>

          {/* Phải: khách, tiền + thanh toán */}
          <Flex vertical gap={14} style={{ flex: '2 1 340px', minWidth: 0, height: '100%' }}>
            <Card size="small" style={{ flex: 'none' }} title={`${order.customerName} · ${order.customerPhone}`}
              extra={<Button size="small" icon={<Icon name="phone" size={14} />} href={`tel:${order.customerPhone}`}>Gọi</Button>}>
              <Descriptions size="small" column={1} items={[
                order.receiverPhone && order.receiverPhone !== order.customerPhone && { key: 'r', label: 'Người nhận', children: `${order.receiverName || ''} ${order.receiverPhone}` },
                order.receiverStreet && { key: 'a', label: 'Địa chỉ', children: `${order.receiverStreet}, ${order.deliveryAreaName || ''}` },   // đơn tại quầy: tiêu đề đã ghi, không lặp
                order.receivingStaffName && { key: 's', label: 'NV tiếp nhận', children: order.receivingStaffName },
                order.note && { key: 'n', label: 'Ghi chú', children: <span style={{ whiteSpace: 'pre-line' }}>{order.note}</span> }
              ].filter(Boolean)} />
            </Card>

            <Card size="small" title="Tiền" {...fill}
              extra={payment && <Button size="small" icon={<Icon name="printer" size={14} />} onClick={() => inHoaDon(order, payment)}>In hóa đơn</Button>}>
              <Flex vertical gap={10}>
                <Flex justify="space-between"><Typography.Text type="secondary">Dịch vụ</Typography.Text>{vnd(itemsTotal)}</Flex>
                <Flex justify="space-between"><Typography.Text type="secondary">Phí giao nhận</Typography.Text>{vnd(order.shippingFee)}</Flex>
                {order.discountAmount > 0 && (
                  <Flex justify="space-between"><Typography.Text type="secondary">Khuyến mãi {order.promotionName ? `(${order.promotionName})` : ''}</Typography.Text><Typography.Text type="success">−{vnd(order.discountAmount)}</Typography.Text></Flex>
                )}
                <TotalRow label="Tổng" amount={order.totalPrice} />

                {payment ? (
                  <Alert type="success" showIcon message={<>Đã thu {vnd(payment.amount)} · {payment.paymentMethodName} · {dateTime(payment.paymentDate)}
                    {payment.transactionId && <> · Mã GD <span className="mono">{payment.transactionId}</span></>}</>} />
                ) : !canPay ? (
                  order.status !== 'CANCELLED' && <Typography.Text type="secondary">{shipHome ? 'Khách thanh toán tiền mặt hoặc PayOS khi shipper giao đồ.' : 'Thu tiền khi khách tới nhận lại đồ.'}</Typography.Text>
                ) : (
                  <Flex vertical gap={10}>
                    <Radio.Group optionType="button" buttonStyle="solid" value={pay.methodId} aria-label="Phương thức thanh toán"
                      options={payMethods.map(m => ({ value: m.id, label: m.name }))} onChange={e => setPay({ ...pay, methodId: e.target.value })} />
                    <Button type="primary" size="large" block className="btn-action" loading={busy || gatewayLoading} icon={<Icon name="card" size={16} />} onClick={confirmPay}>
                      {isPayOS
                        ? `${atCounter ? 'Khách tới quầy lấy: PayOS ' : 'Thanh toán qua cổng PayOS · '}${vnd(payAmount)}`
                        : isVNPay
                          ? `Thanh toán qua cổng VNPay · ${vnd(order.totalPrice)}`
                          : `${atCounter ? 'Khách tới quầy lấy: thu ' : 'Thu '}${vnd(payAmount)}${order.status === 'SHIPPED' ? '' : ' và trả đồ'}`}
                    </Button>
                  </Flex>
                )}
              </Flex>
            </Card>
          </Flex>
        </Flex>
      </Flex>

      <Modal open={!!photo} title="Lưu ảnh đóng gói" okText="Lưu ảnh" cancelText="Hủy" confirmLoading={busy} destroyOnHidden onCancel={() => setPhoto(null)}
        onOk={async () => { if (await run(() => api.post(`/api/orders/${id}/images`, { imgUrl: photo.src, note: photo.note }), 'Đã lưu ảnh')) setPhoto(null); }}>
        {photo && <Flex vertical gap={12}>
          <img src={photo.src} alt="Ảnh vừa chụp" style={{ maxHeight: 280, objectFit: 'contain', borderRadius: 8, background: '#EEF4FC' }} />
          <Input maxLength={255} showCount value={photo.note} onChange={e => setPhoto({ ...photo, note: e.target.value })} placeholder="Ghi chú: số túi, gấp/treo…" />
        </Flex>}
      </Modal>
    </div>
  );
}
