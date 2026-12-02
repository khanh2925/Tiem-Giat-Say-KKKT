import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Alert, App, Avatar, Button, Card, Descriptions, Flex, Form, Image, Input, InputNumber, List, Modal, Popconfirm, Radio, Select, Space, Steps, Tag, Typography, Upload } from 'antd';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import OrderTimeline from '../../components/common/OrderTimeline';
import { PageHeader, Loading, ErrorBox, Stepper, TotalRow, FULL_H } from '../../components/common/ui';
import { api } from '../../services/api';
import { ORDER_STATUS } from '../../constants/status';
import { vnd, orderCode, dateTime, shipText, slotText, unit, stepOf, QTY, chuanSoLuong, qtyText } from '../../utils/format';
import { isPayOSMethod, isVNPayMethod, parseGatewayReturn } from '../../utils/payment';
import { readPhoto } from '../../utils/image';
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
  const [adding, setAdding] = useState(false);     // hộp thêm dịch vụ
  const [addingPhoto, setAddingPhoto] = useState(false);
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
  const steps = STEPS.filter(s => order.isDelivery || !s.ship);
  const stepIndex = steps.findIndex(s => s.statuses.includes(order.status));
  const next = nextStep(order, !!payment);
  const goTo = (status) => run(() => api.put(`/api/orders/${id}/status?status=${status}`), `Đã chuyển: ${ORDER_STATUS[status].label}`);
  const itemsTotal = order.items.reduce((sum, i) => sum + i.subtotal, 0);

  // ----- Món trong đơn -----
  const changeQty = (item, quantity) => run(() => api.put(`/api/orders/${id}/details/${item.detailId}`, { quantity, itemCondition: item.itemCondition }));
  const saveCondition = (item, text) => {
    if (text === (item.itemCondition || '')) return;
    run(() => api.put(`/api/orders/${id}/details/${item.detailId}`, { quantity: item.quantity, itemCondition: text }), 'Đã lưu tình trạng');
  };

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
            <Card size="small" title="Đồ trong đơn" {...fill}
              extra={editable ? <Button size="small" icon={<Icon name="plus" size={14} />} onClick={() => setAdding(true)}>Thêm dịch vụ</Button> : <Tag>Đã khóa sửa</Tag>}>
              <List dataSource={order.items} rowKey="detailId" renderItem={item => (
                <List.Item actions={[
                  editable ? <Stepper key="q" typing="blur" value={item.quantity} unit={unit(item.unit)} rawUnit={item.unit} step={stepOf(item.unit)} onChange={v => changeQty(item, v)} /> : <b key="q">{qtyText(item.quantity, item.unit)}</b>,
                  <b key="t" style={{ display: 'inline-block', minWidth: 90, textAlign: 'right' }}>{vnd(item.subtotal)}</b>,
                  editable && (
                    <Popconfirm key="x" title={`Xóa "${item.serviceName}" khỏi đơn?`} description="Đã gọi xác nhận với khách." okText="Xóa" cancelText="Hủy" okButtonProps={{ danger: true }}
                      onConfirm={() => run(() => api.del(`/api/orders/${id}/details/${item.detailId}`), 'Đã xóa dịch vụ')}>
                      <Button type="text" danger icon={<Icon name="trash" size={15} />} aria-label={`Xóa ${item.serviceName}`} />
                    </Popconfirm>
                  )
                ].filter(Boolean)}>
                  <List.Item.Meta avatar={<Avatar shape="square" size={44} src={services.find(s => s.id === item.serviceId)?.imageUrl} icon={<Icon name="shirt" />} />}
                    title={item.serviceName}
                    description={editable
                      ? <Input size="small" variant="underlined" maxLength={255} showCount defaultValue={item.itemCondition || ''} placeholder="Ghi tình trạng: vết bẩn, rách, sứt chỉ…"
                        aria-label={`Tình trạng ${item.serviceName}`} onBlur={e => saveCondition(item, e.target.value.trim())} />
                      : item.itemCondition || 'Không ghi chú tình trạng'} />
                </List.Item>
              )} />
            </Card>

            <Card size="small" title={`Ảnh tiếp nhận (${order.images.length})`} style={{ flex: 'none' }}
              extra={order.status !== 'COMPLETED' && order.status !== 'CANCELLED' && (
                <Button size="small" icon={<Icon name="camera" size={14} />} onClick={() => setAddingPhoto(true)}>Thêm ảnh</Button>
              )}>
              {order.images.length === 0 ? <Typography.Text type="secondary">Chưa có ảnh nào.</Typography.Text> : (
                <Flex gap={10} style={{ overflowX: 'auto' }}>
                  {order.images.map(img => (
                    <Flex key={img.id} align="center" gap={8} style={{ flex: 'none', width: 230, padding: 6, border: '1px solid #E2E7EE', borderRadius: 8 }}>
                      <Image src={img.imgUrl} alt={img.note || 'Ảnh tiếp nhận'} width={48} height={48} style={{ objectFit: 'cover', borderRadius: 6 }} />
                      <Typography.Text type="secondary" ellipsis style={{ flex: 1, fontSize: 12.5 }}>{img.note || 'Không ghi chú'}</Typography.Text>
                      {order.status !== 'COMPLETED' && order.status !== 'CANCELLED' && (
                        <Popconfirm title="Xóa ảnh này?" okText="Xóa" cancelText="Hủy" okButtonProps={{ danger: true }} onConfirm={() => run(() => api.del(`/api/orders/${id}/images/${img.id}`), 'Đã xóa ảnh')}>
                          <Button size="small" type="text" danger icon={<Icon name="x" size={14} />} aria-label="Xóa ảnh" />
                        </Popconfirm>
                      )}
                    </Flex>
                  ))}
                </Flex>
              )}
            </Card>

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
                { key: 'a', label: 'Địa chỉ', children: order.receiverStreet ? `${order.receiverStreet}, ${order.deliveryAreaName || ''}` : 'Gửi và nhận đồ tại quầy' },
                order.receivingStaffName && { key: 's', label: 'NV nhận', children: order.receivingStaffName },
                order.note && { key: 'n', label: 'Ghi chú', children: <span style={{ whiteSpace: 'pre-line' }}>{order.note}</span> }
              ].filter(Boolean)} />
            </Card>

            <Card size="small" title="Tiền" {...fill}>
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

      {adding && <AddItemModal order={order} services={services} run={run} onClose={() => setAdding(false)} />}
      {addingPhoto && <PhotoModal orderId={id} run={run} onClose={() => setAddingPhoto(false)} />}
    </div>
  );
}

// Hộp thêm dịch vụ vào đơn (chỉ sau khi đã gọi khách)
function AddItemModal({ order, services, run, onClose }) {
  const [form] = Form.useForm();
  // T13: Bỏ các dịch vụ đã có trong đơn để nhân viên không thêm trùng
  const existingIds = new Set((order.items || []).map(i => i.serviceId));
  const availableServices = services.filter(s => !existingIds.has(s.id));
  const serviceId = Form.useWatch('serviceId', form);
  const svc = availableServices.find(s => s.id === serviceId);
  const u = svc?.unit === 'KG' ? 'KG' : 'ITEM';
  const { min, max } = QTY[u];
  const save = async (values) => {
    const qty = chuanSoLuong(u, values.quantity);
    if (await run(() => api.post(`/api/orders/${order.id}/details`, { ...values, quantity: qty, itemCondition: values.itemCondition || '' }), 'Đã thêm dịch vụ')) onClose();
  };
  return (
    <Modal open title="Thêm dịch vụ" okText="Lưu" cancelText="Hủy" onCancel={onClose} onOk={() => form.submit()} destroyOnHidden>
      <Alert type="warning" showIcon style={{ marginBottom: 14 }} message={`Đã gọi xác nhận với khách ${order.customerPhone} chưa? Chỉ thêm khi khách đồng ý.`} />
      <Form form={form} layout="vertical" onFinish={save} requiredMark={false} initialValues={{ quantity: 1 }}>
        <Form.Item name="serviceId" label="Dịch vụ" rules={[{ required: true, message: 'Chọn dịch vụ cần thêm' }]}>
          <Select showSearch optionFilterProp="label" placeholder="Chọn dịch vụ…"
            notFoundContent="Tất cả dịch vụ đều đã có trong đơn"
            options={availableServices.map(s => ({ value: s.id, label: `${s.name} · ${vnd(s.price)}/${unit(s.unit)}` }))} />
        </Form.Item>
        <Flex gap={12}>
          <Form.Item name="quantity" label="Số lượng" rules={[{ required: true, type: 'number', min, max, message: u === 'KG' ? 'Từ 0,1 đến 100 kg' : 'Số nguyên từ 1 đến 100' }]} style={{ flex: 1 }}>
            <InputNumber min={min} max={max} step={stepOf(u)} precision={u === 'KG' ? 1 : 0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="itemCondition" label="Tình trạng" style={{ flex: 2 }}>
            <Input maxLength={255} showCount placeholder="Nếu có" />
          </Form.Item>
        </Flex>
      </Form>
    </Modal>
  );
}

// Hộp thêm ảnh tiếp nhận: chọn ảnh từ máy (dataURL) hoặc dán đường dẫn
function PhotoModal({ orderId, run, onClose }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const imgUrl = Form.useWatch('imgUrl', form);
  const save = async (values) => {
    if (!values.imgUrl.trim()) return message.error('Chọn ảnh hoặc dán đường dẫn ảnh');
    if (await run(() => api.post(`/api/orders/${orderId}/images`, { imgUrl: values.imgUrl.trim(), note: values.note || '' }), 'Đã thêm ảnh')) onClose();
  };
  // Trả false để Upload không tự gửi file lên server
  const pick = (file) => { readPhoto(file).then(url => form.setFieldValue('imgUrl', url)).catch(() => message.error('Không đọc được ảnh này.')); return false; };

  return (
    <Modal open title="Thêm ảnh tiếp nhận" okText="Lưu" cancelText="Hủy" onCancel={onClose} onOk={() => form.submit()} destroyOnHidden>
      <Form form={form} layout="vertical" onFinish={save} requiredMark={false} initialValues={{ imgUrl: '', note: '' }}>
        <Form.Item label="Ảnh">
          <Space direction="vertical" style={{ width: '100%' }}>
            <Upload accept="image/*" showUploadList={false} beforeUpload={pick}><Button icon={<Icon name="camera" size={14} />}>Chọn ảnh từ máy</Button></Upload>
            {/* Ảnh chọn từ máy là chuỗi dataURL rất dài: không hiện trong ô link */}
            <Input placeholder="Hoặc dán đường dẫn ảnh https://…" value={imgUrl?.startsWith('data:') ? '' : imgUrl} onChange={e => form.setFieldValue('imgUrl', e.target.value)} />
            {imgUrl && <Image src={imgUrl} alt="Ảnh sắp lưu" style={{ maxHeight: 240, objectFit: 'contain', borderRadius: 8 }} />}
          </Space>
        </Form.Item>
        <Form.Item name="imgUrl" hidden><Input /></Form.Item>
        <Form.Item name="note" label="Ghi chú" style={{ marginBottom: 0 }}>
          <Input placeholder="Vết bẩn, rách… (nếu có)" maxLength={255} showCount />
        </Form.Item>
      </Form>
    </Modal>
  );
}
