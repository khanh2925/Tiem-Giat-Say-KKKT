import { useEffect, useState } from 'react';
import { App, Button, Card, Checkbox, Flex, Form, Input, InputNumber, Modal, QRCode, Radio, Segmented, Tag, Typography } from 'antd';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { PageHeader, Tabs, SearchBox, QuickSelectChips, Loading, Empty, ErrorBox } from '../../components/common/ui';
import { orderCode, vnd, date, dateTime } from '../../utils/format';
import { isPayOSMethod } from '../../utils/payment';
import './NhanVien.css';

const TABS = [
  { key: 'PICKUP', label: 'Lấy đồ' },
  { key: 'RETURN', label: 'Giao đồ' },
  { key: 'HISTORY', label: 'Lịch sử' }
];
// Lọc lịch sử theo kết quả
const RESULTS = [{ value: 'ALL', label: 'Tất cả' }, { value: 'DELIVERED', label: 'Xong' }, { value: 'FAILED', label: 'Thất bại' }];
const FAIL_REASONS = ['Không gặp khách', 'Khách hẹn lại', 'Sai địa chỉ', 'Không liên lạc được'];
const FORM_TITLE = { pickup: 'Xác nhận đã lấy đồ', deliver: 'Xác nhận đã giao đồ', fail: 'Báo không lấy/giao được' };
const DELIVERY_PAYMENT_METHODS = [{ value: 'CASH', label: 'Tiền mặt' }, { value: 'PAYOS', label: 'PayOS' }];

// Việc còn phải làm = chưa xong và chưa thất bại
const isActive = (t) => t.deliveryStatus === 'ASSIGNED' || t.deliveryStatus === 'DELIVERING';

// Nhớ các lượt shipper đang giữ (trên máy này) để biết lượt nào bị tiệm hủy giữa chừng, kể cả khi tải lại trang
const keepKey = (uid) => 'kkkt_ship_active_' + uid;
const readKept = (uid) => { try { return JSON.parse(localStorage.getItem(keepKey(uid))) || []; } catch { return []; } };
const writeKept = (uid, list) => { try { localStorage.setItem(keepKey(uid), JSON.stringify(list)); } catch { /* bỏ qua */ } };
const REFRESH_MS = 30000;
// Ngày hôm nay dạng YYYY-MM-DD theo giờ máy, để so với ngày hẹn của lượt
const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const isFuture = (t) => !!t.expectedDeliveryDate && String(t.expectedDeliveryDate).slice(0, 10) > todayISO();
const PAYOS_CHECK_MS = 5000;

export default function Shipper() {
  const { user } = useAuth();
  const { message, notification, modal } = App.useApp();
  const [tasks, setTasks] = useState([]);
  const [history, setHistory] = useState([]);
  const [tab, setTab] = useState('PICKUP');
  const [keyword, setKeyword] = useState('');
  const [result, setResult] = useState('ALL');      // lọc lịch sử: tất cả / xong / thất bại
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(null);   // hộp xác nhận: { task, kind: pickup|deliver|fail }
  const [busyIds, setBusyIds] = useState({});
  const [payosEnabled, setPayosEnabled] = useState(true);

  useEffect(() => {
    api.get('/api/payment-methods')
      .then((list) => setPayosEnabled(list.some((m) => m.isActive && isPayOSMethod(m))))
      .catch(() => {});
  }, []);

  // Tải việc đang có và lịch sử của shipper đang đăng nhập (staffId = id tài khoản)
  // silent = lần tự làm mới: lỗi thì bỏ qua, giữ danh sách cũ
  function load(silent = false) {
    return Promise.all([
      api.get(`/api/delivery-assignments/my-tasks?staffId=${user.id}`),
      api.get(`/api/delivery-assignments/history?staffId=${user.id}`)
    ])
      .then(([mine, done]) => {
        const active = mine.filter(isActive);
        setTasks(active); setHistory(done.filter((t) => !isActive(t))); setError('');
        warnClosed(active);
      })
      .catch((e) => { if (!silent) setError(e.message); return false; })
      .finally(() => setLoading(false));
  }

  // Lượt đang giữ mà biến mất (không phải shipper tự bấm) = tiệm đã hủy: báo đơn nào, lý do (nhật ký UNASSIGN trong MongoDB)
  function warnClosed(active) {
    const gone = readKept(user.id).filter((k) => !active.some((a) => a.id === k.id));
    writeKept(user.id, active.map((a) => ({ id: a.id, orderId: a.orderId, type: a.assignmentType })));
    gone.forEach(async (k) => {
      const logs = await api.get(`/api/orders/${k.orderId}/logs`).catch(() => []);
      const why = logs.filter((l) => l.type === 'UNASSIGN' && Number(l.data?.assignmentId) === k.id).pop();
      notification.warning({
        key: 'closed-' + k.id, duration: 0, placement: 'top',
        message: `${orderCode(k.orderId)} · Không cần đi ${k.type === 'PICKUP' ? 'lấy' : 'giao'} nữa`,
        description: why ? `${why.message} (lúc ${dateTime(why.at)}).` : 'Tiệm đã thay đổi lượt này. Gọi tiệm nếu cần hỏi thêm.'
      });
    });
  }

  // Tải lần đầu, rồi tự làm mới mỗi 30 giây và mỗi khi quay lại màn hình (shipper ít khi tự bấm làm mới)
  useEffect(() => {
    load();
    const timer = setInterval(() => load(true), REFRESH_MS);
    const onFocus = () => document.visibilityState === 'visible' && load(true);
    document.addEventListener('visibilitychange', onFocus);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', onFocus); };
  }, [user.id]);

  // Gọi 1 thao tác trên lượt giao nhận rồi tải lại
  async function act(task, action, body) {
    if (busyIds[task.id]) return;
    setBusyIds((m) => ({ ...m, [task.id]: true }));
    try {
      const res = await api.put(`/api/delivery-assignments/${task.id}/${action}?staffId=${user.id}`, body);
      message.success(res.message || 'Đã cập nhật');
      setConfirm(null);
      if (action !== 'start') writeKept(user.id, readKept(user.id).filter((k) => k.id !== task.id)); // tự làm xong: không báo
    } catch (e) {
      message.error(e.message);
    } finally {
      setBusyIds((m) => { const n = { ...m }; delete n[task.id]; return n; });
    }
    load(); // lỗi thì lượt có thể đã đổi (đơn bị hủy, đã có người làm) -> vẫn tải lại cho đúng
  }

  // Tìm theo mã đơn (DH-0012 hoặc 12), tên, SĐT, địa chỉ; tab Lịch sử lọc thêm theo kết quả
  const q = keyword.trim().toLowerCase();
  const match = (t) => !q || [orderCode(t.orderId), String(t.orderId), t.receiverName, t.customerName, t.receiverPhone, t.customerPhone, t.receiverAddress]
    .some((v) => (v || '').toLowerCase().includes(q));
  // Việc đang có: lượt hôm nay (kể cả trễ từ hôm trước) lên trước, lượt của ngày tới xếp sau, theo ngày rồi buổi
  const byDay = (a, b) => String(a.expectedDeliveryDate).localeCompare(String(b.expectedDeliveryDate)) || (a.sessionId ?? 0) - (b.sessionId ?? 0);
  const list = (tab === 'HISTORY'
    ? history.filter((t) => result === 'ALL' || t.deliveryStatus === result)
    : tasks.filter((t) => t.assignmentType === tab).sort((a, b) => isFuture(a) - isFuture(b) || byDay(a, b))).filter(match);
  const firstFuture = tab === 'HISTORY' ? -1 : list.findIndex(isFuture);
  const askStart = (t) => modal.confirm({
    title: `Bắt đầu đi ${t.assignmentType === 'PICKUP' ? 'lấy đồ' : 'giao đồ'} ${orderCode(t.orderId)}?`,
    content: `${t.receiverName || t.customerName} · ${t.receiverAddress || 'chưa có địa chỉ'}`,
    okText: 'Bắt đầu đi', cancelText: 'Chưa',
    onOk: () => act(t, 'start')
  });
  const tabItems = TABS.map((t) => ({ ...t, count: t.key === 'HISTORY' ? history.length : tasks.filter((x) => x.assignmentType === t.key).length }));
  const today = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' });

  return (
    <div className="page">
      <PageHeader title="Việc giao nhận" sub={today} onRefresh={load}>
        <SearchBox value={keyword} onChange={setKeyword} placeholder="Mã đơn, tên, SĐT, địa chỉ" />
      </PageHeader>

      <Flex gap={8} wrap align="center">
        <Tabs items={tabItems} value={tab} onChange={setTab} />
        {tab === 'HISTORY' && <Segmented value={result} onChange={setResult} options={RESULTS} />}
      </Flex>

      {loading ? <Loading /> : <ErrorBox text={error} />}
      {!loading && !error && (
        <div className="kd-grid">
          {list.length === 0 && (
            <Card style={{ gridColumn: '1 / -1' }}>
              <Empty text={q || (tab === 'HISTORY' && result !== 'ALL') ? 'Không có lượt nào khớp bộ lọc.' : 'Hết việc ở mục này rồi.'} />
            </Card>
          )}

          {/* Thẻ việc: mã đơn + loại việc ở tiêu đề, trạng thái góc phải */}
          {list.map((t, i) => {
            const future = isFuture(t);
            const phone = t.receiverPhone || t.customerPhone;
            const isPickup = t.assignmentType === 'PICKUP';
            return (
              <div key={t.id} style={{ display: 'contents' }}>
              {i === firstFuture && (
                <Typography.Text strong type="secondary" style={{ gridColumn: '1 / -1', marginTop: i ? 8 : 0 }}>Ngày tới · chưa tới ngày hẹn, chưa đi được</Typography.Text>
              )}
              <Card hoverable size="small" title={<><span className="code">{orderCode(t.orderId)}</span> · {isPickup ? 'Lấy đồ' : 'Giao đồ'}</>}
                extra={<StatusChip type="delivery" status={t.deliveryStatus} />}>
                <div>
                  <Typography.Text strong style={{ fontSize: 16, display: 'block' }}>{t.receiverName || t.customerName}</Typography.Text>
                  <a href={`tel:${phone}`} className="b">{phone}</a>
                </div>
                <Flex gap={8} align="flex-start"><Icon name="map" size={16} /><Typography.Text type="secondary">{t.receiverAddress || 'Chưa có địa chỉ'}</Typography.Text></Flex>
                {/* Đồ trong đơn: biết trước mình đi lấy/giao những gì */}
                {t.items?.length > 0 && (
                  <Flex gap={8} align="flex-start"><Icon name="shirt" size={16} /><Typography.Text type="secondary">{t.items.join(' · ')}</Typography.Text></Flex>
                )}
                {t.orderNote && <Flex gap={8} align="flex-start"><Icon name="edit" size={16} /><Typography.Text type="secondary">{t.orderNote}</Typography.Text></Flex>}
                <Flex gap={8} align="center" wrap>
                  <Icon name="clock" size={16} />
                  <Typography.Text type="secondary" style={{ flex: 1 }}>
                    {tab === 'HISTORY' ? (t.deliveredAt ? dateTime(t.deliveredAt) : date(t.expectedDeliveryDate)) : `${t.sessionName ? 'Buổi ' + t.sessionName.toLowerCase() + ' · ' : ''}${date(t.expectedDeliveryDate)}`}
                  </Typography.Text>
                  {!isPickup && (t.paymentReceived
                    ? <Tag color="success" style={{ marginInlineEnd: 0 }}>Đã thanh toán</Tag>
                    : (t.totalPrice != null && <span>Thu <strong>{vnd(t.totalPrice)}</strong></span>))}
                </Flex>

                {/* Nút thao tác chỉ hiện với việc chưa xong */}
                {isActive(t) && (
                  <Flex gap={8} className="kd-actions">
                    <Button size="large" href={`tel:${phone}`} aria-label="Gọi khách" icon={<Icon name="phone" size={18} />} />
                    {t.deliveryStatus === 'ASSIGNED' ? (future
                      ? <Tag style={{ flex: 1, margin: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>Hẹn {date(t.expectedDeliveryDate)}</Tag>
                      : <Button size="large" type="primary" loading={!!busyIds[t.id]} disabled={!!busyIds[t.id]} onClick={() => askStart(t)}>Bắt đầu đi</Button>
                    ) : (
                      <>
                        <Button size="large" danger onClick={() => setConfirm({ task: t, kind: 'fail' })}>Không gặp</Button>
                        <Button size="large" type="primary" onClick={() => setConfirm({ task: t, kind: isPickup ? 'pickup' : 'deliver' })}>
                          {isPickup ? 'Lấy thành công' : 'Giao thành công'}
                        </Button>
                      </>
                    )}
                  </Flex>
                )}
              </Card>
              </div>
            );
          })}
        </div>
      )}

      {confirm && (
        <ConfirmModal key={confirm.task.id} {...confirm} payosEnabled={payosEnabled}
          task={tasks.find((task) => task.id === confirm.task.id) ?? confirm.task}
          onClose={() => { setConfirm(null); load(); }} onSubmit={act} />
      )}
    </div>
  );
}

function ConfirmModal({ task, kind, payosEnabled, onClose, onSubmit }) {
  const { message, modal } = App.useApp();
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const [payosAction, setPayosAction] = useState(null);
  const [checkout, setCheckout] = useState(null);
  const method = Form.useWatch('paymentMethod', form);
  const cashReceived = Form.useWatch('cashReceived', form);
  const paid = checkout?.paid ?? task.paymentReceived;
  const payosPending = !paid && (checkout?.pending ?? task.payosPending);
  const canDeliver = paid || (!payosPending && method === 'CASH' && cashReceived);
  const zeroTotal = task.totalPrice != null && Math.round(task.totalPrice) === 0;
  const payosUrl = `/api/delivery-assignments/${task.id}/payos`;

  useEffect(() => {
    if (kind !== 'deliver' || paid || !payosPending || payosAction) return;

    let stopped = false;
    let timer;
    const schedule = () => { timer = window.setTimeout(check, PAYOS_CHECK_MS); };

    async function check() {
      if (document.visibilityState !== 'visible') {
        schedule();
        return;
      }
      try {
        const result = await api.put(`${payosUrl}?action=CHECK`);
        if (stopped) return;
        setCheckout(result);
        if (result.paid || !result.pending) {
          if (result.warning) message.warning(result.warning, 8);
          else if (result.paid) message.success('Đơn đã được thanh toán đủ');
          else message.info('Mã PayOS đã đóng');
          return;
        }
      } catch {
        // Tự thử lại khi mạng hoặc PayOS tạm thời gián đoạn.
      }
      if (!stopped) schedule();
    }

    schedule();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [kind, message, paid, payosAction, payosPending, payosUrl]);

  async function managePayos(action) {
    setPayosAction(action);
    try {
      const result = await api.put(`${payosUrl}?action=${action}`);
      setCheckout(result);
      if (result.warning) message.warning(result.warning, 8);
      else if (result.paid) message.success('Đã nhận đủ tiền');
      else if (action === 'CHECK') message.info(result.pending ? 'PayOS chưa xác nhận đủ tiền' : 'Mã PayOS đã đóng');
      else if (action === 'CANCEL') message.success('Đã hủy mã PayOS');
    } catch (e) {
      message.error(e.message);
    } finally {
      setPayosAction(null);
    }
  }

  const send = async ({ bagCount, reason, note = '' }) => {
    if (busy || payosAction || (kind === 'deliver' && !canDeliver)) return;
    setBusy(true);
    try {
      if (kind === 'pickup') await onSubmit(task, 'pickup-success', { bagCount: bagCount == null ? null : Number(bagCount), note });
      if (kind === 'deliver') await onSubmit(task, 'deliver-success', paid ? { note } :
        { paymentMethod: 'CASH', isPaymentConfirmed: cashReceived, note });
      if (kind === 'fail') await onSubmit(task, 'failed', { reason, note });
    } finally {
      setBusy(false);
    }
  };

  const working = busy || !!payosAction;
  return (
    <Modal open title={FORM_TITLE[kind]} okText={kind === 'deliver' ? 'Xác nhận giao' : 'Xác nhận'} cancelText="Hủy"
      okButtonProps={{ danger: kind === 'fail', size: 'large', disabled: working || (kind === 'deliver' && !canDeliver) }}
      cancelButtonProps={{ size: 'large', disabled: working }} closable={!working} maskClosable={!working} keyboard={!working}
      confirmLoading={busy} onOk={() => form.submit()} onCancel={onClose} destroyOnHidden>
      <Typography.Text type="secondary">{orderCode(task.orderId)} · {task.receiverName || task.customerName}</Typography.Text>
      <Form form={form} layout="vertical" requiredMark={false} onFinish={send}
        initialValues={{ bagCount: 1, paymentMethod: 'CASH', cashReceived: false, reason: FAIL_REASONS[0], note: '' }} style={{ marginTop: 12 }}>
        {kind === 'pickup' && (
          <Form.Item name="bagCount" label="Số túi đồ đã nhận" rules={[{ type: 'number', min: 1, max: 50, message: 'Số túi từ 1 đến 50' }]}>
            <InputNumber size="large" min={1} max={50} precision={0} inputMode="numeric" style={{ width: 140 }} />
          </Form.Item>
        )}
        {kind === 'deliver' && (
          <>
            <Form.Item>
              <Typography.Text strong>{paid ? 'Đã thanh toán' : 'Số tiền cần thu'} · {vnd(task.totalPrice)}</Typography.Text>
              {checkout?.warning && (
                <Typography.Text type="warning" style={{ display: 'block', marginTop: 4 }}>
                  {checkout.warning}
                </Typography.Text>
              )}
            </Form.Item>
            {!paid && !payosPending && (
              <Form.Item name="paymentMethod" label="Phương thức thanh toán">
                <Radio.Group options={payosEnabled ? DELIVERY_PAYMENT_METHODS : DELIVERY_PAYMENT_METHODS.filter((m) => m.value !== 'PAYOS')}
                  disabled={working} onChange={() => form.setFieldValue('cashReceived', false)} />
              </Form.Item>
            )}
            {!paid && !payosPending && method === 'CASH' && (
              <Form.Item name="cashReceived" valuePropName="checked" preserve={false}>
                <Checkbox disabled={working || task.totalPrice == null}>
                  {zeroTotal ? 'Xác nhận đơn không còn tiền phải thu' : 'Đã nhận đủ tiền mặt từ khách'}
                </Checkbox>
              </Form.Item>
            )}
            {!paid && (method === 'PAYOS' || payosPending) && (
              <Form.Item>
                <Flex vertical align="start" gap={12}>
                  {checkout?.qrCode && <QRCode value={checkout.qrCode} size={180} />}
                  {checkout?.qrCode && <Typography.Text>Khách quét mã bằng ứng dụng ngân hàng.</Typography.Text>}
                  {payosPending && (
                    <Typography.Text type="secondary" role="status">Đang chờ PayOS xác nhận thanh toán…</Typography.Text>
                  )}
                  <Flex wrap gap={8}>
                    {!checkout?.paymentUrl && (
                      <Button htmlType="button" disabled={working || zeroTotal || task.totalPrice == null}
                        loading={payosAction === 'CREATE'} onClick={() => managePayos('CREATE')}>
                        {payosPending ? 'Hiện mã PayOS' : 'Tạo mã PayOS'}
                      </Button>
                    )}
                    {checkout?.paymentUrl && <Button href={checkout.paymentUrl} target="_blank" rel="noopener noreferrer">Mở PayOS</Button>}
                    {payosPending && (
                      <>
                        <Button htmlType="button" disabled={working} loading={payosAction === 'CHECK'} onClick={() => managePayos('CHECK')}>
                          Kiểm tra ngay
                        </Button>
                        <Button htmlType="button" disabled={working} loading={payosAction === 'CANCEL'} onClick={() => modal.confirm({ title: 'Hủy mã PayOS này?', content: 'Khách sẽ không quét mã cũ được nữa. Dùng khi khách trả tiền mặt thay.', okText: 'Hủy mã', cancelText: 'Không', okButtonProps: { danger: true }, onOk: () => managePayos('CANCEL') })}>
                          Hủy mã PayOS
                        </Button>
                      </>
                    )}
                  </Flex>
                </Flex>
              </Form.Item>
            )}
          </>
        )}
        {kind === 'fail' && (
          <Form.Item name="reason" label="Lý do" trigger="onSelect" getValueProps={(v) => ({ selected: v })}>
            <QuickSelectChips options={FAIL_REASONS} className="kd-tag" />
          </Form.Item>
        )}
        <Form.Item name="note" style={{ marginBottom: 0 }}>
          <Input.TextArea rows={2} placeholder="Ghi chú (không bắt buộc)" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
