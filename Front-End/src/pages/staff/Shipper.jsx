import { useEffect, useState } from 'react';
import { App, Button, Card, Checkbox, Flex, Form, Input, InputNumber, Modal, Segmented, Typography } from 'antd';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { PageHeader, Tabs, SearchBox, QuickSelectChips, Loading, Empty, ErrorBox } from '../../components/common/ui';
import { orderCode, vnd, date, dateTime } from '../../utils/format';
import './NhanVien.css';

const TABS = [
  { key: 'PICKUP', label: 'Lấy hàng' },
  { key: 'RETURN', label: 'Giao hàng' },
  { key: 'HISTORY', label: 'Lịch sử' }
];
// Lọc lịch sử theo kết quả
const RESULTS = [{ value: 'ALL', label: 'Tất cả' }, { value: 'DELIVERED', label: 'Xong' }, { value: 'FAILED', label: 'Thất bại' }];
const FAIL_REASONS = ['Không gặp khách', 'Khách hẹn lại', 'Sai địa chỉ', 'Không liên lạc được'];
const FORM_TITLE = { pickup: 'Xác nhận đã lấy đồ', deliver: 'Xác nhận đã giao đồ', fail: 'Báo không lấy/giao được' };

// Việc còn phải làm = chưa xong và chưa thất bại
const isActive = (t) => t.deliveryStatus === 'ASSIGNED' || t.deliveryStatus === 'DELIVERING';

export default function Shipper() {
  const { user } = useAuth();
  const { message } = App.useApp();
  const [tasks, setTasks] = useState([]);
  const [history, setHistory] = useState([]);
  const [tab, setTab] = useState('PICKUP');
  const [keyword, setKeyword] = useState('');
  const [result, setResult] = useState('ALL');      // lọc lịch sử: tất cả / xong / thất bại
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(null);   // hộp xác nhận: { task, kind: pickup|deliver|fail }

  // Tải việc đang có và lịch sử của shipper đang đăng nhập (staffId = id tài khoản)
  function load() {
    return Promise.all([
      api.get(`/api/delivery-assignments/my-tasks?staffId=${user.id}`),
      api.get(`/api/delivery-assignments/history?staffId=${user.id}`)
    ])
      .then(([mine, done]) => { setTasks(mine.filter(isActive)); setHistory(done.filter((t) => !isActive(t))); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }
  useEffect(() => { load(); }, [user.id]);

  // Gọi 1 thao tác trên lượt giao nhận rồi tải lại
  async function act(task, action, body) {
    try {
      const res = await api.put(`/api/delivery-assignments/${task.id}/${action}?staffId=${user.id}`, body);
      message.success(res.message || 'Đã cập nhật');
      setConfirm(null);
    } catch (e) {
      message.error(e.message);
    }
    load(); // lỗi thì lượt có thể đã đổi (đơn bị hủy, đã có người làm) -> vẫn tải lại cho đúng
  }

  // Tìm theo mã đơn (DH-0012 hoặc 12), tên, SĐT, địa chỉ; tab Lịch sử lọc thêm theo kết quả
  const q = keyword.trim().toLowerCase();
  const match = (t) => !q || [orderCode(t.orderId), String(t.orderId), t.receiverName, t.customerName, t.receiverPhone, t.customerPhone, t.receiverAddress]
    .some((v) => (v || '').toLowerCase().includes(q));
  const list = (tab === 'HISTORY' ? history.filter((t) => result === 'ALL' || t.deliveryStatus === result) : tasks.filter((t) => t.assignmentType === tab)).filter(match);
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
          {list.map((t) => {
            const phone = t.receiverPhone || t.customerPhone;
            const isPickup = t.assignmentType === 'PICKUP';
            return (
              <Card key={t.id} hoverable size="small" title={<><span className="code">{orderCode(t.orderId)}</span> · {isPickup ? 'Lấy đồ' : 'Giao đồ'}</>}
                extra={<StatusChip type="delivery" status={t.deliveryStatus} />}>
                <div>
                  <Typography.Text strong style={{ fontSize: 16, display: 'block' }}>{t.receiverName || t.customerName}</Typography.Text>
                  <a href={`tel:${phone}`} className="b">{phone}</a>
                </div>
                <Flex gap={8} align="flex-start"><Icon name="map" size={16} /><Typography.Text type="secondary">{t.receiverAddress || 'Chưa có địa chỉ'}</Typography.Text></Flex>
                <Flex gap={8} align="center" wrap>
                  <Icon name="clock" size={16} />
                  <Typography.Text type="secondary" style={{ flex: 1 }}>
                    {tab === 'HISTORY' ? (t.deliveredAt ? dateTime(t.deliveredAt) : date(t.expectedDeliveryDate)) : `${t.sessionName ? 'Ca ' + t.sessionName.toLowerCase() + ' · ' : ''}${date(t.expectedDeliveryDate)}`}
                  </Typography.Text>
                  {!isPickup && t.totalPrice != null && <span>Tiền đơn <strong>{vnd(t.totalPrice)}</strong></span>}
                </Flex>

                {/* Nút thao tác chỉ hiện với việc chưa xong */}
                {isActive(t) && (
                  <Flex gap={8} className="kd-actions">
                    <Button size="large" href={`tel:${phone}`} aria-label="Gọi khách" icon={<Icon name="phone" size={18} />} />
                    {t.deliveryStatus === 'ASSIGNED' ? (
                      <Button size="large" type="primary" onClick={() => act(t, 'start')}>Bắt đầu đi</Button>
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
            );
          })}
        </div>
      )}

      {confirm && <ConfirmModal {...confirm} onClose={() => setConfirm(null)} onSubmit={act} />}
    </div>
  );
}

// Hộp xác nhận lấy thành công (số túi) / giao thành công (đã chuyển khoản) / không gặp (lý do), kèm ghi chú
function ConfirmModal({ task, kind, onClose, onSubmit }) {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);

  const send = async ({ bagCount, paid, reason, note = '' }) => {
    setBusy(true);
    if (kind === 'pickup') await onSubmit(task, 'pickup-success', { bagCount: Number(bagCount) || null, note });
    if (kind === 'deliver') await onSubmit(task, 'deliver-success', { isPaymentConfirmed: !!paid, note });
    if (kind === 'fail') await onSubmit(task, 'failed', { reason, note });
    setBusy(false);
  };

  return (
    <Modal open title={FORM_TITLE[kind]} okText="Xác nhận" cancelText="Hủy" okButtonProps={{ danger: kind === 'fail', size: 'large' }} cancelButtonProps={{ size: 'large' }}
      confirmLoading={busy} onOk={() => form.submit()} onCancel={onClose} destroyOnHidden>
      <Typography.Text type="secondary">{orderCode(task.orderId)} · {task.receiverName || task.customerName}</Typography.Text>
      <Form form={form} layout="vertical" requiredMark={false} onFinish={send} initialValues={{ bagCount: 1, paid: false, reason: FAIL_REASONS[0], note: '' }} style={{ marginTop: 12 }}>
        {kind === 'pickup' && (
          <Form.Item name="bagCount" label="Số túi đồ đã nhận">
            <InputNumber size="large" min={1} inputMode="numeric" style={{ width: 140 }} />
          </Form.Item>
        )}
        {kind === 'deliver' && (
          <Form.Item name="paid" valuePropName="checked">
            <Checkbox>Khách đã chuyển khoản đủ {vnd(task.totalPrice)}</Checkbox>
          </Form.Item>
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
