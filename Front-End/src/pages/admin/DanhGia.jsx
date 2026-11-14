import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import Icon from '../../components/common/Icon';
import { PageHeader, SearchBox, Loading, Empty, ErrorBox, useToast } from '../../components/common/ui';
import { orderCode, date } from '../../utils/format';
import './DanhGia.css';

// "★★★★☆" cho số sao n
const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);

// Màn đánh giá của khách: điểm trung bình, phân bố sao, danh sách, ẩn đánh giá vi phạm (UC18, không cho xóa để giữ lịch sử)
export default function DanhGia() {
  const [reviews, setReviews] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [star, setStar] = useState(0);       // 0 = mọi số sao
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, showToast] = useToast();

  useEffect(() => {
    api.get('/api/reviews')
      .then(setReviews)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  // Ẩn đánh giá vi phạm (khách khác không thấy nữa), bấm lần nữa thì hiện lại
  async function toggleHidden(r) {
    if (!r.hidden && !window.confirm(`Ẩn đánh giá của ${r.customerName}? Khách khác sẽ không thấy đánh giá này nữa.`)) return;
    try {
      const updated = await api.put(`/api/reviews/${r.id}/toggle-hidden`);
      setReviews(reviews.map(x => (x.id === r.id ? updated : x)));
      showToast(updated.hidden ? 'Đã ẩn đánh giá' : 'Đã hiện lại đánh giá');
    } catch (e) { showToast(e.message, true); }
  }

  // Thống kê chỉ tính đánh giá đang hiện (đúng như khách thấy)
  const visible = reviews.filter(r => !r.hidden);
  const avg = visible.length ? visible.reduce((s, r) => s + r.rating, 0) / visible.length : 0;
  const countOf = (n) => visible.filter(r => r.rating === n).length;
  const maxCount = Math.max(1, ...[1, 2, 3, 4, 5].map(countOf));

  // Lọc theo số sao và từ khóa (tên khách, mã đơn, nội dung)
  const kw = keyword.trim().toLowerCase();
  const shown = reviews.filter(r => (!star || r.rating === star) &&
    (!kw || [r.customerName, orderCode(r.orderId), r.comment].some(t => t?.toLowerCase().includes(kw))));

  return (
    <div className="page">
      <PageHeader title="Đánh giá">
        <SearchBox value={keyword} onChange={setKeyword} placeholder="Tên khách, mã đơn, nội dung" />
      </PageHeader>

      {/* Điểm trung bình + phân bố sao (bấm 1 thanh để lọc) */}
      <section className="dg-top">
        <div className="col dg-avg">
          <span className="small dg-soft">Điểm trung bình</span>
          <strong className="dg-avg-fig">{avg.toFixed(1)}<span className="dg-soft">/5</span></strong>
          <span aria-hidden="true" className="dg-avg-stars">{stars(Math.round(avg))}</span>
          <span className="small dg-soft">{visible.length} lượt đánh giá{reviews.length > visible.length ? ` · ${reviews.length - visible.length} đã ẩn` : ''}</span>
        </div>
        <div className="card card-pad col dg-bars">
          {[5, 4, 3, 2, 1].map(n => (
            <button key={n} className="row dg-bar" aria-pressed={star === n} onClick={() => setStar(star === n ? 0 : n)}>
              <span className="b dg-bar-n">{n} ★</span>
              <span className="dg-track"><span className="dg-fill" style={{ width: (countOf(n) * 100 / maxCount) + '%' }} /></span>
              <span className="dg-bar-count">{countOf(n)}</span>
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

      {loading && <Loading />}
      {!loading && <ErrorBox text={error} />}
      {!loading && !error && shown.length === 0 && <Empty text="Chưa có đánh giá nào khớp." />}

      {/* Thẻ đánh giá */}
      <section className="dg-list">
        {shown.map(r => (
          <article key={r.id} className={'card col dg-card' + (r.rating <= 2 ? ' low' : '') + (r.hidden ? ' dg-hidden' : '')}>
            <div className="row">
              <span className="avatar dg-icon"><Icon name="star" size={20} /></span>
              <div className="spacer">
                <strong className="b small">{r.customerName}</strong>
                <div className="row xs muted"><span className="mono">{orderCode(r.orderId)}</span><span>{date(r.createdAt)}</span></div>
              </div>
              <span aria-label={r.rating + ' sao'} className="dg-stars">{stars(r.rating)}</span>
            </div>
            <div className="row dg-tags">
              {r.serviceSummary && <span className="chip chip-gray">{r.serviceSummary}</span>}
              {r.hidden && <span className="chip chip-warn">Đã ẩn</span>}
            </div>
            <p className="small ink2 dg-text">{r.comment || <i className="muted">Khách không để lại lời nhắn.</i>}</p>
            <div className="row">
              <span className="spacer" />
              <button className="btn btn-sm" onClick={() => toggleHidden(r)}>{r.hidden ? 'Hiện lại' : 'Ẩn'}</button>
            </div>
          </article>
        ))}
      </section>

      {toast}
    </div>
  );
}
