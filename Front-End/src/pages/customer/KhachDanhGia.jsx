import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { PageHeader, Loading, Empty, ErrorBox } from '../../components/common/ui';
import { orderCode, dateTime } from '../../utils/format';
import { BackButton, OrderItems } from './KhachChung';

const STAR_TEXT = ['Chưa chọn', 'Rất tệ', 'Chưa ổn', 'Tạm được', 'Hài lòng', 'Rất hài lòng'];
const QUICK = ['Sạch thơm', 'Đúng hẹn', 'Ủi phẳng', 'Nhân viên thân thiện', 'Giá hợp lý', 'Giao trễ', 'Còn vết bẩn'];

export default function KhachDanhGia() {
  const { user } = useAuth();
  const [orders, setOrders] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const [selId, setSelId] = useState(null); // mã đơn đang xem; null = điện thoại đang xem danh sách
  const [stars, setStars] = useState(0);
  const [chips, setChips] = useState([]);
  const [comment, setComment] = useState('');
  const [formErr, setFormErr] = useState('');
  const [sending, setSending] = useState(false);
  const [sentId, setSentId] = useState(null);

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
  const current = orders.find(o => o.id === selId) || pending[0] || rated[0];
  const review = current && reviewOf(current.id);

  // Chọn đơn khác thì làm trống form
  const pick = (id) => { setSelId(id); setStars(0); setChips([]); setComment(''); setFormErr(''); setSentId(null); };
  const toggleChip = (c) => setChips(chips.includes(c) ? chips.filter(x => x !== c) : [...chips, c]);

  // Gửi đánh giá: ghép chip góp ý nhanh vào đầu nhận xét
  const send = async () => {
    if (!stars) { setFormErr('Chọn số sao trước khi gửi.'); return; }
    setSending(true);
    try {
      const text = [chips.join(', '), comment.trim()].filter(Boolean).join('. ');
      await api.post('/api/reviews', { orderId: current.id, customerId: user.id, rating: stars, comment: text });
      await load();
      setSelId(current.id);
      setSentId(current.id);
    } catch (e) { setFormErr(e.message); }
    setSending(false);
  };

  const item = (o) => (
    <button key={o.id} className={'kh-item' + (o.id === current?.id ? ' on' : '')} onClick={() => pick(o.id)}>
      <span className="code">{orderCode(o.id)} · giao {dateTime(o.returnedDate) || '—'}</span>
      <strong>{o.items.map(i => i.serviceName).join(' · ')}</strong>
      {reviewOf(o.id) && <StarRow n={reviewOf(o.id).rating} />}
    </button>
  );

  return (
    <div className="kh-page">
      <PageHeader title="Đánh giá đơn" sub="Chấm sao cho các đơn đã hoàn tất để tiệm phục vụ tốt hơn." />
      <div className={'kh-split' + (selId ? ' has-detail' : '')}>
        <aside className="card kh-list">
          <h2 className="kh-group">Chờ đánh giá · {pending.length}</h2>
          {pending.length === 0 && <Empty text="Bạn đã đánh giá hết các đơn đã xong." />}
          {pending.map(item)}
          <h2 className="kh-group">Đã đánh giá · {rated.length}</h2>
          {rated.map(item)}
        </aside>

        <section className="kh-detail">
          <BackButton label="Danh sách đơn" onClick={() => setSelId(null)} />
          {!current && <div className="card"><Empty text="Bạn chưa có đơn nào hoàn tất để đánh giá." /></div>}
          {sentId === current?.id && <p className="kh-note ok" role="status"><Icon name="check" />Cảm ơn bạn! Đánh giá đơn {orderCode(current.id)} đã gửi tới tiệm.</p>}

          {current && (
            <OrderItems order={current} title={
              <div className="kh-top">
                <span className="kh-id">{orderCode(current.id)}</span>
                <StatusChip status={current.status} />
                <span className="small muted">Đã giao {dateTime(current.returnedDate)}</span>
              </div>
            } />
          )}

          {/* Form đánh giá cho đơn chưa đánh giá */}
          {current && !review && (
            <div className="card kh-card">
              <h2 className="section-title">Đơn này thế nào?</h2>
              <div>
                <span className="lbl">Bạn chấm mấy sao? *</span>
                <div className="kh-stars">
                  {[1, 2, 3, 4, 5].map(n => (
                    <button key={n} className={'kh-star' + (n <= stars ? ' on' : '')} aria-label={n + ' sao'} onClick={() => { setStars(n); setFormErr(''); }}>
                      <Icon name="star" size={22} />
                    </button>
                  ))}
                  <span className="b ink2">{STAR_TEXT[stars]}</span>
                </div>
              </div>
              <div>
                <span className="lbl">Điều bạn thấy (chọn nhiều)</span>
                <div className="kh-picks">
                  {QUICK.map(c => <button key={c} className={'kh-pick' + (chips.includes(c) ? ' on' : '')} aria-pressed={chips.includes(c)} onClick={() => toggleChip(c)}>{c}</button>)}
                </div>
              </div>
              <label>
                <span className="lbl">Góp ý thêm (không bắt buộc)</span>
                <textarea className="in" value={comment} onChange={e => setComment(e.target.value)} placeholder="Điều bạn hài lòng hoặc chưa hài lòng" />
              </label>
              {stars > 0 && stars <= 2 && (
                <p className="kh-note warn">Đồ có vấn đề cần tiệm xử lý? <Link to="/ho-tro">Tạo yêu cầu hỗ trợ</Link> để tiệm liên hệ lại.</p>
              )}
              <ErrorBox text={formErr} />
              <div><button className="btn btn-primary" onClick={send} disabled={sending}>{sending ? 'Đang gửi…' : 'Gửi đánh giá'}</button></div>
            </div>
          )}

          {/* Đánh giá đã gửi */}
          {review && (
            <div className="card kh-card">
              <h2 className="section-title">Đánh giá của bạn</h2>
              <div className="row"><StarRow n={review.rating} size={22} /><span className="b ink2">{STAR_TEXT[review.rating]}</span></div>
              {review.comment && <p className="kh-note">{review.comment}</p>}
              <span className="xs muted">Gửi lúc {dateTime(review.createdAt)}</span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

// Hàng sao chỉ để xem
function StarRow({ n, size = 14 }) {
  return (
    <span className="row" style={{ gap: 2 }} aria-label={n + ' sao'}>
      {[1, 2, 3, 4, 5].map(i => <span key={i} className={'kh-star-sm' + (i <= n ? ' on' : '')}><Icon name="star" size={size} /></span>)}
    </span>
  );
}
