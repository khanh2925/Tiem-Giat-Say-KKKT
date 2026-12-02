import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Alert, App, Button, Card, Flex, Form, Input, Modal, Radio, Select, Typography, theme } from 'antd';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { Tabs, Loading, Empty, ErrorBox } from '../../components/common/ui';
import { SUPPORT_STATUS, ORDER_STATUS } from '../../constants/status';
import { orderCode, dateTime, reqCode, parseSupportChat } from '../../utils/format';
import { BackButton, PickList } from './KhachChung';

const { Text, Title } = Typography;
// Chủ đề chọn nhanh, dùng làm tiêu đề yêu cầu
const TOPICS = ['Hỏi tiến độ', 'Đổi lịch giao', 'Chất lượng giặt', 'Thanh toán', 'Khác'];
const DONE = ['RESOLVED', 'CLOSED'];
// Nhãn trạng thái giống trang Đơn của tôi (icon + chữ), dùng nhãn cho khách
const Chip = ({ status }) => <StatusChip type="support" status={status} label={SUPPORT_STATUS[status]?.customerLabel} />;

export default function KhachHoTro() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { token } = theme.useToken();
  const initialOrderId = useLocation().state?.orderId ?? null;
  const [requests, setRequests] = useState(null);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [pickedTab, setTab] = useState(null); // null = tự chọn tab có yêu cầu
  const [selId, setSelId] = useState(null);   // null = điện thoại đang xem danh sách
  const [creating, setCreating] = useState(!!initialOrderId);

  // Tải yêu cầu hỗ trợ (mới nhất trước) và đơn của khách để chọn đơn liên quan
  const load = (silent = false) => api.get(`/api/support-requests/customer/${user.id}`)
    .then(list => { setRequests(list.sort((a, b) => b.id - a.id)); setError(''); })
    .catch(e => { if (!silent) setError(e.message); });

  useEffect(() => {
    load();
    const timer = setInterval(() => load(true), 20000);   // tự làm mới 20 giây/lần: tiệm trả lời là thấy, không phải tải lại trang
    api.get(`/api/orders/customer/${user.id}`).then(list => setOrders(list.sort((a, b) => b.id - a.id))).catch(() => {});
    return () => clearInterval(timer);
  }, [user.id]);

  if (error) return <ErrorBox text={error} />;
  if (!requests) return <Loading />;

  // Chia 2 tab giống trang Đơn của tôi: đang mở / đã xong
  const openList = requests.filter(r => !DONE.includes(r.status));
  const doneList = requests.filter(r => DONE.includes(r.status));
  const tab = pickedTab || (openList.length || !doneList.length ? 'open' : 'done');
  const list = tab === 'open' ? openList : doneList;
  const current = list.find(r => r.id === selId) || list[0];
  const tabs = [
    { key: 'open', label: 'Đang mở', count: openList.length },
    { key: 'done', label: 'Đã xong', count: doneList.length }
  ];
  const switchTab = (t) => { setTab(t); setSelId(null); };

  // Gửi xong: tải lại, mở tab "Đang mở" và chọn yêu cầu vừa tạo
  const onSent = async (created) => { await load(); setCreating(false); setTab('open'); setSelId(created.id); };

  return (
    <div className={'kh-split kh-toggle kh-fill' + (selId ? ' has-detail' : '')}>
      <Card className="kh-pane kh-listpane" title={<Tabs items={tabs} value={tab} onChange={switchTab} />} styles={{ body: { padding: 0 } }}
        extra={<Button type="primary" size="small" icon={<Icon name="plus" size={14} />} onClick={() => setCreating(true)}>Tạo</Button>}>
        <PickList items={list} activeId={current?.id} onPick={setSelId}
          empty={tab === 'open' ? 'Không có yêu cầu nào đang mở.' : 'Chưa có yêu cầu nào đã xong.'}
          render={r => (
            <Flex vertical gap={2}>
              <Flex align="center" justify="space-between" gap={8}>
                <span className="mono">{reqCode(r.id)}{r.orderId ? ' · ' + orderCode(r.orderId) : ''}</span>
                <Chip status={r.status} />
              </Flex>
              <Text strong ellipsis>{r.title}</Text>
              <Text type="secondary" style={{ fontSize: 12 }}>{dateTime(r.createdAt)}</Text>
            </Flex>
          )} />
      </Card>

      {/* Chi tiết yêu cầu + phản hồi của tiệm */}
      {current ? (
        <Card className="kh-pane kh-detail"
          title={<Flex align="center" gap={8}><BackButton onClick={() => setSelId(null)} /><span className="mono">{reqCode(current.id)}</span><Chip status={current.status} /></Flex>}
          extra={current.orderId && <Button size="small" onClick={() => navigate('/don-cua-toi', { state: { orderId: current.orderId } })}>Xem đơn {orderCode(current.orderId)}</Button>}>
          <Flex vertical gap={12}>
            <Title level={5} style={{ margin: 0 }}>{current.title}</Title>
            {/* Đoạn hội thoại chat 2 bên sắp xếp theo thứ tự thời gian */}
            <Flex vertical gap={10}>
              {parseSupportChat(current).map(m => {
                const mine = m.from === 'CUSTOMER';
                return (
                  <div key={m.key} style={{
                    maxWidth: '84%', padding: '10px 14px', borderRadius: 14,
                    alignSelf: mine ? 'flex-end' : 'flex-start',
                    background: mine ? token.colorPrimary : '#EEF4FC',
                    color: mine ? '#fff' : undefined, lineHeight: 1.5, whiteSpace: 'pre-line'
                  }}>
                    <div style={{ fontSize: 12, opacity: mine ? 0.85 : 0.7, marginBottom: 2 }}>
                      <b>{mine ? 'Bạn' : 'Tiệm KKKT' + (current.handledByName ? ' – ' + current.handledByName : '')}</b>
                      {m.time ? ' · ' + m.time : ''}
                    </div>
                    {m.text}
                  </div>
                );
              })}
              {!current.response && (
                <Text type="secondary" role="status">Tiệm chưa trả lời. Thường trong 30 phút giờ làm việc.</Text>
              )}
            </Flex>
            {DONE.includes(current.status) && <Alert type="success" showIcon message="Tiệm đã xử lý xong. Vẫn cần hỗ trợ thì nhắn thêm bên dưới." />}
            {/* Nhắn thêm: yêu cầu đã xong cũng mở lại được, chuyển về tab Đang mở */}
            <ReplyBox key={current.id} requestId={current.id} onSent={async () => { await load(); setTab('open'); setSelId(current.id); }} />
          </Flex>
        </Card>
      ) : (
        <Card className="kh-pane kh-detail" title="Yêu cầu hỗ trợ">
          <Empty text='Bấm "Tạo" để gửi yêu cầu, tiệm trả lời trong 30 phút giờ làm việc (8–21h).' />
        </Card>
      )}

      {creating && <SupportModal userId={user.id} orders={orders} initialOrderId={initialOrderId} onClose={() => setCreating(false)} onSent={onSent} />}
    </div>
  );
}

// Hộp tạo yêu cầu: đơn liên quan (không bắt buộc), chủ đề, nội dung
function SupportModal({ userId, orders, initialOrderId, onClose, onSent }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [sending, setSending] = useState(false);

  const send = async (v) => {
    setSending(true);
    try {
      const created = await api.post('/api/support-requests', {
        customerId: userId, orderId: v.orderId ?? null, title: v.title, content: v.content.trim()
      });
      await onSent(created);
    } catch (e) { message.error(e.message); }
    setSending(false);
  };

  return (
    <Modal open title="Tạo yêu cầu hỗ trợ" okText="Gửi yêu cầu" cancelText="Hủy" confirmLoading={sending} onCancel={onClose} onOk={() => form.submit()} destroyOnHidden>
      <Form form={form} layout="vertical" requiredMark={false} onFinish={send} initialValues={initialOrderId ? { orderId: initialOrderId } : undefined}>
        <Form.Item name="orderId" label="Đơn liên quan">
          <Select allowClear placeholder="Không liên quan đơn nào"
            options={orders.map(o => ({ value: o.id, label: `${orderCode(o.id)} · ${ORDER_STATUS[o.status]?.label || o.status}` }))} />
        </Form.Item>
        <Form.Item name="title" label="Chủ đề" rules={[{ required: true, message: 'Chọn một chủ đề để tiệm chuyển đúng người.' }]}>
          <Radio.Group options={TOPICS} />
        </Form.Item>
        <Form.Item name="content" label="Nội dung" rules={[{ required: true, whitespace: true, message: 'Nhập nội dung cần hỗ trợ.' }]} style={{ marginBottom: 0 }}>
          <Input.TextArea rows={4} placeholder="Mô tả vấn đề, tiệm trả lời trong 30 phút giờ làm việc (8–21h)" />
        </Form.Item>
      </Form>
    </Modal>
  );
}

// Ô nhắn thêm cho tiệm ngay trong yêu cầu (gửi xong yêu cầu quay về Chờ xử lý để tiệm thấy)
function ReplyBox({ requestId, onSent }) {
  const { message } = App.useApp();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const send = async () => {
    setSending(true);
    try { await api.put(`/api/support-requests/${requestId}/reply`, { content: text.trim() }); setText(''); await onSent(); }
    catch (e) { message.error(e.message); }
    setSending(false);
  };
  return (
    <Flex gap={8} align="flex-end">
      <Input.TextArea autoSize={{ minRows: 1, maxRows: 4 }} value={text} onChange={e => setText(e.target.value)} placeholder="Nhắn thêm cho tiệm…" aria-label="Nhắn thêm cho tiệm" />
      <Button type="primary" icon={<Icon name="send" size={16} />} disabled={!text.trim()} loading={sending} onClick={send}>Gửi</Button>
    </Flex>
  );
}
