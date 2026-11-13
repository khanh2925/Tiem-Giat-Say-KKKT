import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import Icon from '../../components/common/Icon';
import { orderCode, date } from '../../utils/format';

// "★★★★☆" cho số sao n
const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);

// Màn đánh giá của khách: điểm trung bình, phân bố sao, danh sách, xoá
export default function DanhGia() {
  const [reviews, setReviews] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [star, setStar] = useState(0);       // 0 = mọi số sao
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    api.get('/api/reviews')
      .then(setReviews)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  // Xoá 1 đánh giá rồi bỏ khỏi danh sách đang hiện
  async function remove(r) {
    if (!window.confirm(`Xoá đánh giá của ${r.customerName}?`)) return;
    try {
      await api.del('/api/reviews/' + r.id);
      setReviews(reviews.filter(x => x.id !== r.id));
      setToast('Đã xoá đánh giá');
    } catch (e) { setToast(e.message); }
    setTimeout(() => setToast(''), 2500);
  }

  // Thống kê: trung bình và số lượng theo từng mức sao
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const countOf = (n) => reviews.filter(r => r.rating === n).length;
  const maxCount = Math.max(1, ...[1, 2, 3, 4, 5].map(countOf));

  // Lọc theo số sao và từ khoá (tên khách, mã đơn, nội dung)
  const kw = keyword.trim().toLowerCase();
  const shown = reviews.filter(r => (!star || r.rating === star) &&
    (!kw || [r.customerName, orderCode(r.orderId), r.comment].some(t => t?.toLowerCase().includes(kw))));

  return (
    <div className="page">
      <div className="page-head">
        <h1>Khách nói gì về tiệm</h1>
        <span className="spacer" />
        <label className="row" style={{ position: 'relative', width: 300, maxWidth: '100%' }}>
          <span className="sr">Tìm kiếm</span>
          <Icon name="search" size={16} style={{ position: 'absolute', left: 12, color: 'var(--muted)' }} />
          <input className="in" type="search" style={{ paddingLeft: 36 }} placeholder="Tên khách, mã đơn, nội dung" value={keyword} onChange={e => setKeyword(e.target.value)} />
        </label>
      </div>

      {/* Điểm trung bình + phân bố sao (bấm 1 thanh để lọc) */}
      <section style={{ display: 'flex', flexWrap: 'wrap', gap: 20 }}>
        <div className="col" style={{ gap: 6, padding: '18px 22px', borderRadius: 16, background: 'var(--grad-panel)', color: '#fff', minWidth: 220 }}>
          <span className="small" style={{ color: '#DCEEFF' }}>Điểm trung bình</span>
          <strong style={{ fontSize: 30, fontWeight: 600, lineHeight: 1 }}>{avg.toFixed(1)}<span style={{ fontSize: 20, color: '#DCEEFF' }}>/5</span></strong>
          <span aria-hidden="true" style={{ color: 'var(--sun)', fontSize: 20, letterSpacing: 2 }}>{stars(Math.round(avg))}</span>
          <span className="small" style={{ color: '#DCEEFF' }}>{reviews.length} lượt đánh giá</span>
        </div>
        <div className="card card-pad col" style={{ flex: '1 1 320px', gap: 4 }}>
          {[5, 4, 3, 2, 1].map(n => (
            <button key={n} className="row btn-quiet" aria-pressed={star === n} onClick={() => setStar(star === n ? 0 : n)}
              style={{ border: 0, borderRadius: 8, padding: '4px 8px', background: star === n ? 'var(--accent-soft)' : 'transparent', gap: 12 }}>
              <span className="b" style={{ width: 36 }}>{n} ★</span>
              <span style={{ flex: 1, height: 10, borderRadius: 999, background: 'var(--paper-2)', overflow: 'hidden' }}>
                <span style={{ display: 'block', height: '100%', width: (countOf(n) * 100 / maxCount) + '%', background: 'var(--accent)', borderRadius: 999 }} />
              </span>
              <span style={{ width: 28, textAlign: 'right' }}>{countOf(n)}</span>
            </button>
          ))}
        </div>
      </section>

      {star > 0 && (
        <div className="row small">
          Đang xem đánh giá {star} sao
          <button className="btn btn-sm btn-quiet" onClick={() => setStar(0)}><Icon name="x" size={14} />Bỏ lọc</button>
        </div>
      )}

      {loading && <div className="empty">Đang tải…</div>}
      {!loading && error && <div className="empty err">{error}</div>}
      {!loading && !error && shown.length === 0 && <div className="empty card">Chưa có đánh giá nào khớp.</div>}

      {/* Thẻ đánh giá */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(360px, 100%), 1fr))', gap: 14 }}>
        {shown.map(r => (
          <article key={r.id} className="card col" style={{ padding: 16, borderRadius: 16, gap: 10, borderColor: r.rating <= 2 ? '#F5C2BD' : 'var(--rule)' }}>
            <div className="row" style={{ gap: 12 }}>
              <span className="avatar" style={{ width: 44, height: 44, borderRadius: 12 }}><Icon name="star" size={20} /></span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <strong className="b small">{r.customerName}</strong>
                <div className="row xs muted" style={{ gap: 12 }}><span className="mono">{orderCode(r.orderId)}</span><span>{date(r.createdAt)}</span></div>
              </div>
              <span aria-label={r.rating + ' sao'} style={{ color: 'var(--sun-ink)', letterSpacing: 1 }}>{stars(r.rating)}</span>
            </div>
            {r.serviceSummary && <span className="chip chip-gray" style={{ alignSelf: 'flex-start' }}>{r.serviceSummary}</span>}
            <p className="small ink2" style={{ lineHeight: 1.55 }}>{r.comment || <i className="muted">Khách không để lại lời nhắn.</i>}</p>
            <div className="row">
              <span className="spacer" />
              <button className="btn btn-sm btn-danger" onClick={() => remove(r)}><Icon name="trash" size={14} />Xoá</button>
            </div>
          </article>
        ))}
      </section>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
