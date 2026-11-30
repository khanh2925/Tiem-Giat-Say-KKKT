import { useEffect, useRef, useState } from 'react';
import { Avatar, Button, Card, Flex, Input, Space, Typography, theme } from 'antd';
import Icon from '../common/Icon';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import './ChatWidget.css';

// Câu hỏi gợi ý khi chưa nhắn gì
const QUICK = [
  'Giặt áo vest giá bao nhiêu?',
  'Phí giao nhận bao nhiêu?',
  'Giao hụt 2 lần thì sao?',
  'Có khuyến mãi gì không?',
  'Đơn của tôi tới đâu rồi?'
];

// Hiện chữ của AI: mỗi dòng 1 đoạn, **chữ** thành in đậm, bỏ dấu gạch đầu dòng markdown
export function MdText({ text }) {
  return String(text || '').split('\n').filter(l => l.trim()).map((line, i) => (
    <p key={i}>
      {line.replace(/^\s*[*-]\s+/, '• ').split(/\*\*(.+?)\*\*/).map((part, j) => (j % 2 ? <strong key={j}>{part}</strong> : part))}
    </p>
  ));
}

// Khung chat AI "Hỏi tiệm": nút nổi góc phải dưới, bấm mở khung chat. Gọi POST /api/chat
export default function ChatWidget() {
  const { user } = useAuth();
  const { token } = theme.useToken();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState([]);          // [{ me: true/false, text, bad }]
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [sessionId, setSessionId] = useState(null); // backend trả về để nhớ ngữ cảnh hội thoại
  const listRef = useRef(null);

  // Có tin mới thì cuộn xuống cuối
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [msgs, sending]);

  async function ask(text) {
    const message = text.trim();
    if (!message || sending) return;
    setMsgs(m => [...m, { me: true, text: message }]);
    setInput('');
    setSending(true);
    try {
      const customerId = user?.roleName === 'CUSTOMER' ? user.id : null;
      const res = await api.post('/api/chat', { message, sessionId, customerId });
      setSessionId(res.sessionId);
      setMsgs(m => [...m, { me: false, text: res.answer || 'Mình chưa trả lời được, bạn hỏi lại giúp mình nhé.' }]);
    } catch {
      setMsgs(m => [...m, { me: false, bad: true, text: 'Trợ lý đang bận, bạn thử lại sau hoặc gọi 0909 686 868 nhé.' }]);
    }
    setSending(false);
  }

  // Cuộc trò chuyện mới: xóa tin nhắn và mã phiên
  function reset() {
    setMsgs([]);
    setSessionId(null);
  }

  if (!open) {
    return (
      <Button type="primary" shape="round" size="large" className="chat-fab" aria-label="Hỏi tiệm" icon={<Icon name="chat" size={20} />} onClick={() => setOpen(true)}>
        <span className="chat-fab-text">Hỏi tiệm</span>
      </Button>
    );
  }

  return (
    <Card className="chat-box" role="dialog" aria-label="Trợ lý KKKT"
      title={<Flex align="center" gap={10}><Avatar style={{ background: '#EEF4FC', color: token.colorPrimary }} icon={<Icon name="sparkle" size={18} />} />Trợ lý KKKT</Flex>}
      extra={<Space size={4}>
        <Button type="text" aria-label="Cuộc trò chuyện mới" title="Cuộc trò chuyện mới" icon={<Icon name="plus" size={18} />} onClick={reset} />
        <Button type="text" aria-label="Đóng" title="Đóng" icon={<Icon name="x" size={18} />} onClick={() => setOpen(false)} />
      </Space>}
      styles={{ body: { padding: 0, flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' } }}>
      <div className="chat-list" ref={listRef} aria-live="polite">
        <div className="chat-msg">Chào bạn, mình là trợ lý của tiệm. Bạn cần hỏi giá dịch vụ, phí giao nhận, khuyến mãi hay tình trạng đơn?</div>
        {msgs.map((m, i) => (
          <div key={i} className={'chat-msg' + (m.me ? ' me' : '') + (m.bad ? ' bad' : '')}>
            {m.me ? m.text : <MdText text={m.text} />}
          </div>
        ))}
        {sending && <div className="chat-msg"><Typography.Text type="secondary">Đang trả lời…</Typography.Text></div>}
      </div>

      {msgs.length === 0 && (
        <div className="chat-quick">
          {QUICK.map(q => <Button key={q} size="small" shape="round" onClick={() => ask(q)}>{q}</Button>)}
        </div>
      )}

      <form className="chat-form" onSubmit={e => { e.preventDefault(); ask(input); }}>
        <Space.Compact style={{ width: '100%' }}>
          <Input aria-label="Câu hỏi" value={input} onChange={e => setInput(e.target.value)} placeholder="Nhập câu hỏi…" autoComplete="off" />
          <Button type="primary" htmlType="submit" disabled={sending || !input.trim()}>Gửi</Button>
        </Space.Compact>
      </form>
    </Card>
  );
}
