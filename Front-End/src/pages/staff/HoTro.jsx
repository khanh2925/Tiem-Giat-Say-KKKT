import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, App, Avatar, Button, Card, Flex, Input, List, Typography, theme } from 'antd';
import { api } from '../../services/api';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { PageHeader, Tabs, SearchBox, Empty, ErrorBox, FULL_H } from '../../components/common/ui';
import { useAuth, useBase } from '../../context/AuthContext';
import { SUPPORT_STATUS } from '../../constants/status';
import { orderCode, dateTime } from '../../utils/format';

const STATUS_TABS = [{ key: '', label: 'Tất cả' }, ...Object.entries(SUPPORT_STATUS).map(([key, s]) => ({ key, label: s.label }))];
const reqCode = (id) => 'YC-' + String(id).padStart(3, '0');
// Mã yêu cầu + mã đơn (nếu có)
const codes = (r) => <Typography.Text type="secondary" className="mono" style={{ fontSize: 12.5 }}>{reqCode(r.id)}{r.orderId && ` · Đơn ${orderCode(r.orderId)}`}</Typography.Text>;
// Khung cao bằng nhau, kéo tới đáy màn, thân cuộn bên trong
const box = { height: FULL_H, display: 'flex', flexDirection: 'column', minWidth: 0 };
const boxBody = { flex: 1, minHeight: 0, overflowY: 'auto' };

// Màn hỗ trợ khách (nhân viên/quản lý): danh sách yêu cầu bên trái, chi tiết + trả lời bên phải
export default function HoTro() {
  const base = useBase();   // '/admin' hoặc '/employee'
  const { user } = useAuth();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const { token } = theme.useToken();
  const [requests, setRequests] = useState([]);
  const [status, setStatus] = useState('');     // '' = tất cả
  const [keyword, setKeyword] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Tải lại mỗi khi đổi bộ lọc trạng thái
  const load = () => api.get('/api/support-requests' + (status ? '?status=' + status : ''))
    .then(data => { setRequests(data); setError(''); })
    .catch(e => { setError(e.message); return false; })
    .finally(() => setLoading(false));
  useEffect(() => {
    setLoading(true); load();
    const timer = setInterval(load, 20000);   // tự làm mới 20 giây/lần: khách nhắn thêm là thấy, không phải tải lại trang
    return () => clearInterval(timer);
  }, [status]);

  // Tìm theo mã yêu cầu, mã đơn, tên khách
  const kw = keyword.trim().toLowerCase();
  const shown = requests.filter(r => !kw ||
    [String(r.id), reqCode(r.id), orderCode(r.orderId), r.customerName, r.title].some(t => t?.toLowerCase().includes(kw)));
  const selected = shown.find(r => r.id === selectedId) || shown[0];

  const pick = (r) => { setSelectedId(r.id); setDraft(''); };

  // Gửi phản hồi kèm trạng thái mới (PROCESSING, RESOLVED hoặc CLOSED); người xử lý do máy chủ lấy từ phiên đăng nhập
  async function respond(newStatus) {
    try {
      const updated = await api.put(`/api/support-requests/${selected.id}/respond`, {
        response: draft.trim() || selected.response,
        status: newStatus
      });
      setRequests(requests.map(r => (r.id === updated.id ? updated : r)));
      setDraft('');
      message.success({ RESOLVED: 'Đã đánh dấu đã xử lý', CLOSED: 'Đã đóng yêu cầu' }[newStatus] || 'Đã gửi phản hồi cho khách');
    } catch (e) { message.error(e.message); }
  }

  const isOpen = selected && (selected.status === 'PENDING' || selected.status === 'PROCESSING');
  const canResolve = draft.trim() || selected?.response;
  // Bong bóng tin nhắn: khách bên trái (nền xám), tiệm bên phải (nền xanh)
  const bubble = (us) => ({ maxWidth: '86%', padding: '10px 14px', borderRadius: 14, alignSelf: us ? 'flex-end' : 'flex-start',
    background: us ? token.colorPrimary : token.colorFillQuaternary, color: us ? '#fff' : undefined, lineHeight: 1.5, whiteSpace: 'pre-line' });

  return (
    <div className="page">
      <PageHeader title="Hỗ trợ" onRefresh={load}>
        <SearchBox value={keyword} onChange={setKeyword} placeholder="Mã yêu cầu, mã đơn, tên khách" />
      </PageHeader>
      <ErrorBox text={error} />

      <Flex gap={20} wrap>
        {/* Danh sách yêu cầu */}
        <Card size="small" title={<Tabs items={STATUS_TABS} value={status} onChange={setStatus} />} style={{ ...box, flex: '0 1 420px', minWidth: 0 }} styles={{ body: { ...boxBody, padding: 6 } }} loading={loading}>
          <List dataSource={shown} locale={{ emptyText: <Empty text="Không có yêu cầu nào." /> }} split={false} renderItem={r => (
            <List.Item onClick={() => pick(r)} aria-pressed={r.id === selected?.id} role="button"
              style={{ display: 'block', padding: '10px 12px', borderRadius: 8, cursor: 'pointer', marginBottom: 4, background: r.id === selected?.id ? '#EEF4FC' : undefined }}>
              <Flex justify="space-between" align="center" gap={8}>{codes(r)}<StatusChip type="support" status={r.status} /></Flex>
              <Typography.Text strong ellipsis style={{ display: 'block', margin: '4px 0' }}>{r.title}</Typography.Text>
              <Flex justify="space-between" gap={8}><span>{r.customerName}</span><Typography.Text type="secondary" style={{ fontSize: 12.5 }}>{dateTime(r.createdAt)}</Typography.Text></Flex>
            </List.Item>
          )} />
        </Card>

        {/* Chi tiết yêu cầu đang chọn: tin nhắn cuộn, ô trả lời ở đáy */}
        {selected && (
          <Card size="small" title={selected.title} extra={<StatusChip type="support" status={selected.status} />}
            style={{ ...box, flex: '1 1 480px' }} styles={{ body: { ...boxBody, display: 'flex', flexDirection: 'column', gap: 14 } }}>
            <Flex align="center" gap={12} style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid #E2E7EE', flex: 'none' }}>
              <Avatar size={40} icon={<Icon name="user" size={20} />} />
              <Flex vertical style={{ flex: 1, minWidth: 0 }}>
                <b>{selected.customerName}</b>
                <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>{selected.customerPhone} · {codes(selected)}</Typography.Text>
              </Flex>
              {selected.orderId && <Button size="small" onClick={() => navigate(base + '/don-hang/' + selected.orderId)}>Mở đơn</Button>}
            </Flex>

            {/* Tin nhắn của khách và phản hồi của tiệm */}
            <Flex vertical gap={10} style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
              <div style={bubble(false)}>
                <div style={{ fontSize: 12 }}><b>{selected.customerName}</b> <Typography.Text type="secondary" style={{ fontSize: 12 }}>{dateTime(selected.createdAt)}</Typography.Text></div>
                {selected.content}
              </div>
              {selected.response && (
                <div style={bubble(true)}>
                  <div style={{ fontSize: 12, opacity: 0.85 }}><b>{selected.handledByName || 'Tiệm'}</b> {selected.resolvedAt && dateTime(selected.resolvedAt)}</div>
                  {selected.response}
                </div>
              )}
              {/* Khách nhắn thêm sau khi gửi (mỗi dòng có giờ) */}
              {selected.customerReply && (
                <div style={{ ...bubble(false), whiteSpace: 'pre-line' }}>
                  <div style={{ fontSize: 12 }}><b>{selected.customerName} nhắn thêm</b></div>
                  {selected.customerReply}
                </div>
              )}
            </Flex>

            {/* Ô trả lời: chỉ hiện khi yêu cầu chưa xử lý xong */}
            {isOpen ? (
              <Flex vertical gap={10} style={{ flex: 'none' }}>
                <Input.TextArea rows={3} maxLength={255} showCount value={draft} onChange={e => setDraft(e.target.value)} aria-label="Phản hồi khách"
                  placeholder={selected.response ? 'Viết thêm phản hồi (sẽ thay phản hồi cũ)' : 'Nhập nội dung trả lời khách'} />
                <Flex align="center" gap={10} wrap>
                  <Button type="primary" icon={<Icon name="send" size={16} />} disabled={!draft.trim()} onClick={() => respond('PROCESSING')}>Gửi phản hồi</Button>
                  <Button icon={<Icon name="check" size={16} />} disabled={!canResolve} onClick={() => respond('RESOLVED')}>Đánh dấu đã xử lý</Button>
                  {!canResolve && <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>Trả lời khách trước rồi mới đóng được</Typography.Text>}
                </Flex>
              </Flex>
            ) : selected.status === 'RESOLVED'
              // Đã xử lý: đóng hẳn khi khách không cần hỏi thêm (khách nhắn thêm thì yêu cầu tự mở lại)
              ? <Alert type="success" showIcon message="Yêu cầu đã xử lý xong." style={{ flex: 'none' }}
                  action={<Button size="small" onClick={() => respond('CLOSED')}>Đóng yêu cầu</Button>} />
              : <Alert type="info" showIcon message="Yêu cầu đã đóng." style={{ flex: 'none' }} />}
          </Card>
        )}
      </Flex>
    </div>
  );
}
