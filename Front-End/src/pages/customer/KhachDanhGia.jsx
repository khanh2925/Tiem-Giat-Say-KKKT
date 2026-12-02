import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Alert, App, Button, Card, Checkbox, Flex, Form, Input, Rate, Typography } from 'antd';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Tabs, Loading, ErrorBox } from '../../components/common/ui';
import { orderCode, dateTime } from '../../utils/format';
import { OrderLines, OrderTitle, PickList } from './KhachChung';

const { Text } = Typography;
const STAR_TEXT = ['Chưa chọn', 'Rất tệ', 'Chưa ổn', 'Tạm được', 'Hài lòng', 'Rất hài lòng'];
const QUICK = ['Sạch thơm', 'Đúng hẹn', 'Ủi phẳng', 'Nhân viên thân thiện', 'Giá hợp lý', 'Giao trễ', 'Còn vết bẩn'];

export default function KhachDanhGia() {
  const { user } = useAuth();
  const [orders, setOrders] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const [pickedTab, setTab] = useState(null); // null = tự chọn tab có đơn
  const [selId, setSelId] = useState(useLocation().state?.orderId ?? null);   // đơn đang xem (bấm "Đánh giá" ở đơn nào thì mở sẵn đơn đó); null = điện thoại đang xem danh sách
  const [sentId, setSentId] = useState(null); // đơn vừa gửi đánh giá (hiện lời cảm ơn)

  // Tải đơn đã hoàn tất + đánh giá đã gửi
  const load = () => Promise.all([
    api.get(`/api/orders/customer/${user.id}`),
    api.get(`/api/reviews/customer/${user.id}`)
  ]).then(([os, rs]) => {
    setOrders(os.filter(o => o.status === 'COMPLETED').sort((a, b) => b.id - a.id));
    setReviews(rs);
  }).catch(e => setError(e.message));

  useEffect(() => { load(); }, [user.id]);

  if (error) return <ErrorBox text={error} />;
  if (!orders) return <Loading />;

  const reviewOf = (orderId) => reviews.find(r => r.orderId === orderId);
  const pending = orders.filter(o => !reviewOf(o.id));
  const rated = orders.filter(o => reviewOf(o.id));
  const tab = pickedTab || (selId && rated.some(o => o.id === selId) ? 'rated' : (pending.length || !rated.length ? 'pending' : 'rated'));
  const list = tab === 'pending' ? pending : rated;
  const current = list.find(o => o.id === selId) || list[0];
  const review = current && reviewOf(current.id);
  const tabs = [
    { key: 'pending', label: 'Chờ đánh giá', count: pending.length },
    { key: 'rated', label: 'Đã đánh giá', count: rated.length }
  ];
  const pick = (id) => { setSelId(id); setSentId(null); };
  const switchTab = (t) => { setTab(t); pick(null); };

  // Gửi xong: tải lại, chuyển sang tab "Đã đánh giá" và giữ đơn vừa gửi
  const onSent = async (id) => { await load(); setTab('rated'); setSelId(id); setSentId(id); };

  return (
    <div className={'kh-split kh-toggle kh-fill' + (selId ? ' has-detail' : '')}>
      <Card className="kh-pane kh-listpane" title={<Tabs items={tabs} value={tab} onChange={switchTab} />} styles={{ body: { padding: 0 } }}>
        <PickList items={list} activeId={current?.id} onPick={pick}
          empty={tab === 'rated' ? 'Chưa có đơn nào đã đánh giá.' : orders.length ? 'Bạn đã đánh giá hết các đơn đã xong.' : 'Bạn chưa có đơn nào hoàn tất để đánh giá.'}
          render={o => (
            <Flex vertical gap={2}>
              <Text type="secondary"><span className="mono">{orderCode(o.id)}</span> · giao {dateTime(o.returnedDate) || '—'}</Text>
              <Text strong ellipsis>{o.items.map(i => i.serviceName).join(' · ')}</Text>
              {reviewOf(o.id) && <Rate disabled value={reviewOf(o.id).rating} style={{ fontSize: 14 }} />}
            </Flex>
          )} />
      </Card>

      {current && (
        <Card className="kh-pane kh-detail" title={<OrderTitle order={current} onBack={() => pick(null)} />}
          styles={{ body: { display: 'flex', flexDirection: 'column', gap: 16 } }}>
          {sentId === current.id && <Alert type="success" showIcon role="status" message={`Cảm ơn bạn! Đánh giá đơn ${orderCode(current.id)} đã gửi tới tiệm.`} />}
          <div className="kh-2col">
            <Card size="small" title="Đồ đã gửi"><OrderLines order={current} /></Card>
            {review ? <ReviewView review={review} /> : <ReviewForm key={current.id} order={current} userId={user.id} onSent={onSent} />}
          </div>
        </Card>
      )}
    </div>
  );
}

// Form đánh giá đơn chưa đánh giá: số sao (bắt buộc), góp ý nhanh, góp ý thêm
function ReviewForm({ order, userId, onSent }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const stars = Form.useWatch('rating', form) || 0;
  const chips = Form.useWatch('chips', form) || [];
  const prefixLen = chips.length ? chips.join(', ').length + 2 : 0;
  const maxComment = Math.max(0, 255 - prefixLen);
  const [sending, setSending] = useState(false);

  // Gửi đánh giá: ghép các góp ý nhanh vào đầu nhận xét
  const send = async ({ rating, chips = [], comment = '' }) => {
    setSending(true);
    try {
      const text = [chips.join(', '), comment.trim().slice(0, maxComment)].filter(Boolean).join('. ');
      await api.post('/api/reviews', { orderId: order.id, customerId: userId, rating, comment: text });
      await onSent(order.id);
    } catch (e) { message.error(e.message); }
    setSending(false);
  };

  return (
    <Card size="small" title="Đơn này thế nào?">
      <Form form={form} layout="vertical" requiredMark={false} onFinish={send}>
        <Form.Item label="Bạn chấm mấy sao?">
          <Flex align="center" gap={12}>
            <Form.Item name="rating" noStyle rules={[{ required: true, type: 'number', min: 1, message: 'Chọn số sao trước khi gửi.' }]}>
              <Rate style={{ fontSize: 26 }} />
            </Form.Item>
            <Text strong type="secondary">{STAR_TEXT[stars]}</Text>
          </Flex>
        </Form.Item>
        <Form.Item name="chips" label="Điều bạn thấy (chọn nhiều)">
          <Checkbox.Group options={QUICK} />
        </Form.Item>
        <Form.Item name="comment" label="Góp ý thêm (không bắt buộc)">
          <Input.TextArea rows={2} maxLength={maxComment} showCount placeholder="Điều bạn hài lòng hoặc chưa hài lòng" />
        </Form.Item>
        {stars > 0 && stars <= 2 && (
          <Alert type="warning" showIcon style={{ marginBottom: 14 }} message={<>Đồ có vấn đề cần tiệm xử lý? <Link to="/ho-tro">Tạo yêu cầu hỗ trợ</Link> để tiệm liên hệ lại.</>} />
        )}
        <Button type="primary" htmlType="submit" loading={sending}>Gửi đánh giá</Button>
      </Form>
    </Card>
  );
}

// Đánh giá đã gửi
function ReviewView({ review }) {
  return (
    <Card size="small" title="Đánh giá của bạn">
      <Flex vertical gap={10}>
        <Flex align="center" gap={12}><Rate disabled value={review.rating} style={{ fontSize: 22 }} /><Text strong type="secondary">{STAR_TEXT[review.rating]}</Text></Flex>
        {review.comment && <div style={{ whiteSpace: 'pre-line' }}>{review.comment}</div>}
        {review.hidden && <Alert type="warning" showIcon message="Tiệm đã ẩn đánh giá này vì không phù hợp quy định, khách khác không thấy." />}
        <Text type="secondary" style={{ fontSize: 12 }}>Gửi lúc {dateTime(review.createdAt)}</Text>
      </Flex>
    </Card>
  );
}
