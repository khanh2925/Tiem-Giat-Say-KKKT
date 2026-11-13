import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import Icon from '../../components/common/Icon';
import { PageHeader, SearchBox, Loading, Empty, ErrorBox, useToast } from '../../components/common/ui';
import { orderCode, date } from '../../utils/format';
import './DanhGia.css';

// "★★★★☆" cho số sao n
const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);

// Màn đánh giá của khách: điểm trung bình, phân bố sao, danh sách, xóa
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

  // Xóa 1 đánh giá rồi bỏ khỏi danh sách đang hiện
  async function remove(r) {
    if (!window.confirm(`Xóa đánh giá của ${r.customerName}?`)) return;
    try {
      await api.del('/api/reviews/' + r.id);
      setReviews(reviews.filter(x => x.id !== r.id));
      showToast('Đã xóa đánh giá');
    } catch (e) { showToast(e.message, true); }
  }

  // Thống kê: trung bình và số lượng theo từng mức sao
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const countOf = (n) => reviews.filter(r => r.rating === n).length;
  const maxCount = Math.max(1, ...[1, 2, 3, 4, 5].map(countOf));

  // Lọc theo số sao và từ khóa (tên khách, mã đơn, nội dung)
  const kw = keyword.trim().toLowerCase();
  const shown = reviews.filter(r => (!star || r.rating === star) &&
    (!kw || [r.customerName, orderCode(r.orderId), r.comment].some(t => t?.toLowerCase().includes(kw))));

  return (
    <div className="page">
      <PageHeader title="Đánh giá" sub="Khách nói gì về tiệm sau mỗi đơn">
        <SearchBox value={keyword} onChange={setKeyword} placeholder="Tên khách, mã đơn, nội dung" />
      </PageHeader>

      {/* Điểm trung bình + phân bố sao (bấm 1 thanh để lọc) */}
      <section className="dg-top">
        <div className="col dg-avg">
          <span className="small dg-soft">Điểm trung bình</span>
          <strong className="dg-avg-fig">{avg.toFixed(1)}<span className="dg-soft">/5</span></strong>
          <span aria-hidden="true" className="dg-avg-stars">{stars(Math.round(avg))}</span>
          <span className="small dg-soft">{reviews.length} lượt đánh giá</span>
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
          <article key={r.id} className={'card col dg-card' + (r.rating <= 2 ? ' low' : '')}>
            <div className="row">
              <span className="avatar dg-icon"><Icon name="star" size={20} /></span>
              <div className="spacer">
                <strong className="b small">{r.customerName}</strong>
                <div className="row xs muted"><span className="mono">{orderCode(r.orderId)}</span><span>{date(r.createdAt)}</span></div>
              </div>
              <span aria-label={r.rating + ' sao'} className="dg-stars">{stars(r.rating)}</span>
            </div>
            {r.serviceSummary && <span className="chip chip-gray">{r.serviceSummary}</span>}
            <p className="small ink2 dg-text">{r.comment || <i className="muted">Khách không để lại lời nhắn.</i>}</p>
            <div className="row">
              <span className="spacer" />
              <button className="btn btn-sm btn-danger" onClick={() => remove(r)}><Icon name="trash" size={14} />Xóa</button>
            </div>
          </article>
        ))}
      </section>

      {toast}
    </div>
  );
}
