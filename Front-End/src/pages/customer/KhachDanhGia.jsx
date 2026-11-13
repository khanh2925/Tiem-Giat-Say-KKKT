import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import { vnd, orderCode, dateTime } from '../../utils/format';
import './KhachTrang.css';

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

  if (error) return <p className="err">{error}</p>;
  if (!orders) return <p className="empty">Đang tải…</p>;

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
    <button key={o.id} className={'kh-item' + (current && o.id === current.id ? ' on' : '')} onClick={() => pick(o.id)}>
      <span className="code">{orderCode(o.id)} · giao {dateTime(o.returnedDate) || '—'}</span>
      <strong>{o.items.map(i => i.serviceName).join(' · ')}</strong>
      {reviewOf(o.id) && <StarRow n={reviewOf(o.id).rating} />}
    </button>
  );

  return (
    <div className={'kh-split' + (selId ? ' has-detail' : '')}>
      <aside className="card kh-list">
        <div className="kh-list-head"><h1>Đánh giá đơn</h1></div>
        <h2 className="kh-group">Chờ đánh giá · {pending.length}</h2>
        {pending.length === 0 && <p className="small muted" style={{ padding: '12px 16px' }}>Bạn đã đánh giá hết các đơn đã xong.</p>}
        {pending.map(item)}
        <h2 className="kh-group">Đã đánh giá · {rated.length}</h2>
        {rated.map(item)}
      </aside>

      <section className="kh-detail">
        <button className="btn btn-sm kh-back" onClick={() => setSelId(null)}><Icon name="back" size={16} />Danh sách đơn</button>
        {!current && <p className="card empty">Bạn chưa có đơn nào hoàn tất để đánh giá.</p>}
        {sentId === current?.id && <div className="kh-ok" role="status"><Icon name="check" />Cảm ơn bạn! Đánh giá đơn {orderCode(current.id)} đã gửi tới tiệm.</div>}

        {current && (
          <div className="card card-pad col" style={{ gap: 12 }}>
            <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
              <span className="mono" style={{ fontSize: 18 }}>{orderCode(current.id)}</span>
              <span className="chip st-done">Hoàn tất</span>
              <span className="small muted">Đã giao {dateTime(current.returnedDate)}</span>
            </div>
            <div>
              {current.items.map(i => (
                <div key={i.detailId} className="kh-line" style={{ padding: '10px 0' }}>
                  <span style={{ flex: 1 }}>{i.serviceName}</span>
                  <span className="ink2">× {i.quantity}</span>
                  <strong style={{ width: 100, textAlign: 'right' }}>{vnd(i.subtotal)}</strong>
                </div>
              ))}
            </div>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="small ink2">Tổng (gồm phí giao nhận {vnd(current.shippingFee)})</span>
              <strong style={{ fontSize: 18, color: 'var(--accent-2)' }}>{vnd(current.totalPrice)}</strong>
            </div>
          </div>
        )}

        {/* Form đánh giá cho đơn chưa đánh giá */}
        {current && !review && (
          <div className="card card-pad col" style={{ gap: 16 }}>
            <h2 style={{ fontSize: 18 }}>Đơn này thế nào?</h2>
            <div>
              <span className="lbl">Bạn chấm mấy sao? *</span>
              <div className="kh-stars">
                {[1, 2, 3, 4, 5].map(n => (
                  <button key={n} className={'kh-star' + (n <= stars ? ' on' : '')} aria-label={n + ' sao'} onClick={() => { setStars(n); setFormErr(''); }}>
                    <Icon name="star" size={22} />
                  </button>
                ))}
                <span className="b ink2" style={{ marginLeft: 8 }}>{STAR_TEXT[stars]}</span>
              </div>
            </div>
            <div>
              <span className="lbl">Điều bạn thấy (chọn nhiều)</span>
              <div className="row" style={{ flexWrap: 'wrap' }}>
                {QUICK.map(c => <button key={c} className={'kh-pick' + (chips.includes(c) ? ' on' : '')} onClick={() => toggleChip(c)}>{c}</button>)}
              </div>
            </div>
            <label>
              <span className="lbl">Góp ý thêm (không bắt buộc)</span>
              <textarea className="in" value={comment} onChange={e => setComment(e.target.value)} placeholder="Điều bạn hài lòng hoặc chưa hài lòng" />
            </label>
            {stars > 0 && stars <= 2 && (
              <p className="small" style={{ padding: '10px 12px', borderRadius: 8, background: 'var(--warn-bg)', color: 'var(--warn-ink)' }}>
                Đồ có vấn đề cần tiệm xử lý? <Link to="/ho-tro" style={{ color: 'inherit', fontWeight: 500 }}>Tạo yêu cầu hỗ trợ</Link> để tiệm liên hệ lại.
              </p>
            )}
            {formErr && <p className="err" role="alert">{formErr}</p>}
            <div><button className="btn btn-primary" onClick={send} disabled={sending}>{sending ? 'Đang gửi…' : 'Gửi đánh giá'}</button></div>
          </div>
        )}

        {/* Đánh giá đã gửi */}
        {review && (
          <div className="card card-pad col" style={{ gap: 12 }}>
            <h2 style={{ fontSize: 18 }}>Đánh giá của bạn</h2>
            <div className="row"><StarRow n={review.rating} size={22} /><span className="b ink2">{STAR_TEXT[review.rating]}</span></div>
            {review.comment && <p style={{ whiteSpace: 'pre-line' }}>{review.comment}</p>}
            <span className="xs muted">Gửi lúc {dateTime(review.createdAt)}</span>
          </div>
        )}
      </section>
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
