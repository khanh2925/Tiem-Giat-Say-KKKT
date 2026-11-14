import { useEffect, useState } from 'react';
import Icon from '../../components/common/Icon';
import { Modal, Loading } from '../../components/common/ui';
import { api } from '../../services/api';
import { vnd, date } from '../../utils/format';
import { unit, StarRow } from './KhachChung';

// "Nguyễn Văn An" -> "N. V. An": đánh giá công khai nên chỉ giữ tên gọi
const shortName = (name = '') => {
  const w = name.trim().split(/\s+/);
  return w.map((x, i) => (i < w.length - 1 ? x[0] + '.' : x)).join(' ') || 'Khách';
};

// Hộp chi tiết dịch vụ: ảnh, mô tả, giá, thêm vào giỏ và đánh giá của khách đã dùng
export default function ChiTietDichVu({ service: s, qty, onChange, onClose }) {
  const [reviews, setReviews] = useState(null);

  useEffect(() => {
    api.get(`/api/reviews/service/${s.id}`).then(setReviews).catch(() => setReviews([]));
  }, [s.id]);

  const avg = reviews?.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;

  return (
    <Modal title={s.name} onClose={onClose} className="dv">
      {s.imageUrl && <img className="dv-img" src={s.imageUrl} alt="" />}
      <p className="small muted">{[s.categoryName, s.description].filter(Boolean).join(' · ')}</p>

      {/* Giá + thêm vào giỏ trên 1 hàng */}
      <div className="dv-buy">
        <span className="tc-price">{vnd(s.price)}<span className="small muted">/{unit(s.unit)}</span></span>
        {qty ? (
          <span className="kh-qty">
            <button type="button" onClick={() => onChange(-1)} aria-label="Bớt một">−</button>
            <span>{qty} {unit(s.unit)}</span>
            <button type="button" onClick={() => onChange(1)} aria-label="Thêm một">+</button>
          </span>
        ) : (
          <button type="button" className="btn btn-primary" onClick={() => onChange(1)}>
            <Icon name="plus" size={16} />Thêm vào giỏ
          </button>
        )}
      </div>

      {/* Đánh giá: lấy từ các đơn đã hoàn tất có dùng dịch vụ này */}
      <section className="dv-reviews">
        <h3 className="section-title">
          Đánh giá
          {reviews?.length > 0 && <span className="dv-avg"><StarRow n={avg} /><b>{avg.toFixed(1).replace('.', ',')}</b><span className="small muted">· {reviews.length} lượt</span></span>}
        </h3>
        {!reviews ? <Loading /> : reviews.length === 0 ? (
          <p className="small muted">Chưa có đánh giá cho dịch vụ này.</p>
        ) : reviews.map(r => (
          <div key={r.id} className="dv-review">
            <div className="row"><StarRow n={r.rating} size={13} /><b className="small">{shortName(r.customerName)}</b><span className="xs muted spacer">{date(r.createdAt)}</span></div>
            {r.comment && <p className="small">{r.comment}</p>}
            {r.serviceSummary && <span className="xs muted">Đơn gồm: {r.serviceSummary}</span>}
          </div>
        ))}
      </section>
    </Modal>
  );
}
