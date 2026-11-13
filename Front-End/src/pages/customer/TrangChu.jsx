import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import { MdText } from '../../components/customer/ChatWidget';
import { SearchBox, Loading, Empty, ErrorBox, useToast } from '../../components/common/ui';
import { api, trackEvent } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { vnd, date } from '../../utils/format';
import { unit } from './KhachChung';
import './TrangChu.css';

const SAMPLES = ['vết bẩn khó tẩy', 'đồ đi tiệc cưới', 'mền dày mùa lạnh', 'giày đá banh', 'áo vest dính mực'];

// Điểm tương đồng ngữ nghĩa từ tìm kiếm AI -> nhãn thân thiện
function matchLabel(score) {
  const level = score >= 0.65 ? 'Rất phù hợp' : score >= 0.55 ? 'Phù hợp' : 'Gợi ý';
  return `${level} (${Math.round(score * 100)}%)`;
}

// Màn Dịch vụ & bảng giá (trang chủ khách): danh mục, tìm theo nghĩa bằng AI, gợi ý, thêm vào giỏ
export default function TrangChu() {
  const { user } = useAuth();
  const me = user?.roleName === 'CUSTOMER' ? user : null;
  const navigate = useNavigate();

  const [services, setServices] = useState([]);
  const [cats, setCats] = useState([]);
  const [promos, setPromos] = useState([]);
  const [rec, setRec] = useState(null);         // { trending, message } từ /api/recommendations
  const [cart, setCart] = useState(null);
  const [cat, setCat] = useState('REC');        // 'REC' = Gợi ý, 'ALL' = tất cả, hoặc id danh mục
  const [q, setQ] = useState('');
  const [results, setResults] = useState(null); // kết quả tìm theo nghĩa: [{ serviceId, score }]
  const [searching, setSearching] = useState(false);
  const [openId, setOpenId] = useState(null);   // dịch vụ đang mở xem mô tả
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, showToast] = useToast();

  // Tải dịch vụ, danh mục, khuyến mãi
  useEffect(() => {
    Promise.all([api.get('/api/services'), api.get('/api/service-categories'), api.get('/api/promotions/active')])
      .then(([s, c, p]) => { setServices(s); setCats(c); setPromos(p); })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  // Gợi ý (AI viết lời mời) tải riêng vì có thể chậm
  useEffect(() => {
    api.get('/api/recommendations' + (me ? '?customerId=' + me.id : '')).then(setRec).catch(() => setRec({ trending: [] }));
  }, [me?.id]);

  // Giỏ của khách đã đăng nhập
  useEffect(() => {
    if (me) api.get(`/api/carts/${me.id}`).then(setCart).catch(() => {});
  }, [me?.id]);

  // Tìm theo nghĩa: GET /api/services/search?q=
  async function search(text) {
    const query = text.trim();
    setQ(text);
    if (!query) return setResults(null);
    setSearching(true);
    try {
      setResults(await api.get('/api/services/search?q=' + encodeURIComponent(query) + '&topK=9'));
    } catch {
      showToast('Chưa tìm được, bạn thử lại sau nhé', true);
    }
    setSearching(false);
  }

  // Bấm vào dịch vụ: mở/đóng mô tả, ghi sự kiện xem cho phần gợi ý
  function toggleOpen(s) {
    if (openId !== s.id) trackEvent('VIEW_SERVICE', s.id, me?.id);
    setOpenId(openId === s.id ? null : s.id);
  }

  // Thêm/bớt 1 đơn vị trong giỏ. Chưa đăng nhập thì chuyển sang đăng nhập
  async function changeQty(s, delta) {
    if (!me) return navigate('/khach/dang-nhap');
    const line = cart?.items.find(i => i.serviceId === s.id);
    const base = `/api/carts/${me.id}/items`;
    try {
      if (delta > 0) setCart(await api.post(base, { serviceId: s.id, quantity: 1 }));
      else if (line.quantity <= 1) { await api.del(`${base}/${line.id}`); setCart(await api.get(`/api/carts/${me.id}`)); }
      else setCart(await api.put(`${base}/${line.id}`, { serviceId: s.id, quantity: line.quantity - 1 }));
      if (delta > 0 && !line) showToast('Đã thêm ' + s.name + ' vào giỏ');
    } catch (e) {
      showToast(e.message, true);
    }
  }

  if (loading) return <Loading />;
  if (error) return <ErrorBox text={error} />;

  // Chọn danh sách dịch vụ cần hiện + nhãn nhỏ trên mỗi thẻ
  const byId = Object.fromEntries(services.map(s => [s.id, s]));
  let shown = [], tags = {}, title = '';
  if (results) {
    title = `Kết quả cho “${q.trim()}”`;
    results.forEach(r => { if (byId[r.serviceId]) { shown.push(byId[r.serviceId]); tags[r.serviceId] = ['vio', matchLabel(r.score)]; } });
  } else if (cat === 'REC') {
    title = 'Gợi ý cho bạn';
    (rec?.trending || []).forEach(t => { if (byId[t.serviceId]) { shown.push(byId[t.serviceId]); tags[t.serviceId] = ['hot', 'Phổ biến tuần này']; } });
  } else if (cat === 'ALL') {
    title = 'Tất cả dịch vụ';
    shown = services;
  } else {
    title = cats.find(c => c.id === cat)?.name;
    shown = services.filter(s => s.categoryId === cat);
  }
  const hero = services.find(s => s.imageUrl)?.imageUrl;
  const items = cart?.items || [];

  return (
    <div className="kh-page tc">
      {/* 1. Architectural Hero Stage (Chuẩn Rinse.com / Airbnb) */}
      <section className="tc-hero" aria-label="Giới thiệu tiệm">
        <div className="tc-hero-text">
          {promos.length > 0 && (
            <div className="tc-promo-list">
              {promos.map(p => (
                <div key={p.id} className="tc-promo">
                  <span className="chip chip-blue">−{p.discount}%</span>
                  <span className="tc-promo-info">
                    <strong>{p.name}</strong>
                    <span className="muted">Đơn từ {p.kg} kg — Hạn đến {date(p.endDate)}</span>
                  </span>
                </div>
              ))}
            </div>
          )}

          <h1>Giặt sạch, ủi phẳng, giao lại tận cửa.</h1>
          <p className="tc-hero-sub">
            Tiệm tới lấy đồ tận nơi, cân ký và chụp ảnh kiểm đồ minh bạch rồi mới báo giá chính thức. Bạn chỉ thanh toán một lần khi đã nhận lại đồ sạch thơm.
          </p>

          <div className="tc-cta">
            <Link to="/dat-lich" className="btn btn-action btn-lg">
              <Icon name="clock" size={18} />Đặt lịch lấy đồ ngay
            </Link>
            <Link to="/tra-cuu-don" className="btn btn-secondary btn-lg">
              <Icon name="search" size={16} />Tra cứu đơn hàng
            </Link>
          </div>

          <div className="tc-trust" aria-label="Cam kết dịch vụ">
            <div className="tc-trust-item">
              <span className="tc-trust-icon"><Icon name="truck" size={16} /></span>
              <div>
                <strong>Giao nhận 2 chiều</strong>
                <span>Đúng hẹn tại Gò Vấp & lân cận</span>
              </div>
            </div>
            <div className="tc-trust-item">
              <span className="tc-trust-icon"><Icon name="camera" size={16} /></span>
              <div>
                <strong>Kiểm đồ minh bạch</strong>
                <span>Chụp ảnh & cân ký từng túi</span>
              </div>
            </div>
            <div className="tc-trust-item">
              <span className="tc-trust-icon"><Icon name="shield" size={16} /></span>
              <div>
                <strong>Giặt riêng từng khách</strong>
                <span>An toàn vải vóc, trả tiền sau</span>
              </div>
            </div>
          </div>
        </div>

        {hero && (
          <div className="tc-hero-media">
            <img src={hero} alt="Giỏ đồ vừa giặt xong tại tiệm" />
            <div className="tc-hero-badge">
              <span className="tc-badge-dot"><Icon name="check-circle" size={18} /></span>
              <div>
                <strong>Quy trình chuẩn 4 bước khép kín</strong>
                <span>Phân loại vải — Giặt khử khuẩn — Sấy thơm — Đóng gói</span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 2. Thanh tìm kiếm ngữ nghĩa tinh gọn (Compact Command Search) */}
      <section className="tc-find" aria-label="Tìm dịch vụ">
        <div className="tc-find-top">
          <div className="tc-find-header">
            <h2>Bạn cần giặt trang phục hay đồ dùng gì?</h2>
            <span className="chip chip-smart"><Icon name="sparkle" size={13} />Tìm thông minh theo mô tả</span>
          </div>
          <form className="tc-search" onSubmit={e => { e.preventDefault(); search(q); }}>
            <SearchBox value={q} onChange={setQ} placeholder="Mô tả tình trạng đồ, vd: áo sơ mi trắng ố vàng, chăn mền dày…" />
            <button type="submit" className="btn btn-primary">Tìm dịch vụ</button>
          </form>
        </div>
        <div className="kh-picks tc-picks">
          <span className="small muted">Gợi ý nhanh:</span>
          {SAMPLES.map(x => <button key={x} type="button" className="kh-pick" onClick={() => search(x)}>{x}</button>)}
        </div>
      </section>

      {/* 3. Danh mục + lưới dịch vụ 4 cột */}
      <section className="kh-stack tc-services" aria-label="Dịch vụ và bảng giá">
        <div className="tc-head-bar">
          <div className="tc-head">
            <h2 aria-live="polite">{searching ? 'Đang tìm…' : title}</h2>
            {services.length > 0 && !searching && (cat !== 'REC' || rec || results) && (
              <span className="tc-count">{shown.length} dịch vụ</span>
            )}
            {results && (
              <button type="button" className="btn btn-sm" onClick={() => search('')}>Xóa tìm kiếm</button>
            )}
          </div>

          {!results && (
            <nav className="tc-cats" aria-label="Loại dịch vụ">
              {[{ id: 'REC', name: 'Gợi ý cho bạn' }, { id: 'ALL', name: 'Tất cả', n: services.length }, ...cats].map(c => {
                const n = c.id === 'REC' ? null : (c.n ?? services.filter(s => s.categoryId === c.id).length);
                if (n === 0) return null;
                return (
                  <button key={c.id} type="button" className={'tab' + (cat === c.id ? ' on' : '')} aria-pressed={cat === c.id}
                    onClick={() => setCat(c.id)}>
                    {c.id === 'REC' && <Icon name="sparkle" size={14} />}{c.name}
                    {n !== null && <span className="tab-count">{n}</span>}
                  </button>
                );
              })}
            </nav>
          )}
        </div>

        {results && <p className="small ink2">Hệ thống đối sánh ngữ nghĩa mô tả của bạn với từng dịch vụ để xếp hạng dịch vụ phù hợp nhất lên đầu.</p>}

        {!results && cat === 'REC' && (
          <div className="tc-rec">
            <Icon name="sparkle" size={18} />
            <div>
              {rec ? <MdText text={rec.message || 'Chưa có gợi ý, bạn xem cả bảng giá nhé.'} /> : <p className="muted">Đang tổng hợp gợi ý cho bạn…</p>}
              <p className="xs muted">Gợi ý dựa trên xu hướng sử dụng dịch vụ trong 7 ngày qua.</p>
            </div>
          </div>
        )}

        {/* Gợi ý đang chờ AI viết (vài giây) thì hiện đang tải, đừng báo "chưa có dịch vụ" */}
        {!results && cat === 'REC' && !rec && <Loading />}

        {shown.length === 0 && !searching && (results || cat !== 'REC' || rec) && (
          <div className="card">
            <Empty text={(results ? `Không có dịch vụ nào khớp “${q.trim()}”. ` : 'Chưa có dịch vụ. ') + 'Thử gõ ngắn hơn, hoặc gọi hotline 0909 686 868 để tiệm báo giá riêng.'} />
          </div>
        )}

        <div className="tc-grid">
          {shown.map(s => {
            const qty = items.find(l => l.serviceId === s.id)?.quantity || 0;
            const tag = tags[s.id];
            return (
              <div key={s.id} className={'tc-tile' + (qty ? ' pick' : '')}>
                <button type="button" className="tc-tile-view" onClick={() => toggleOpen(s)} aria-expanded={openId === s.id}>
                  <span className="tc-tile-media">
                    <img src={s.imageUrl} alt="" loading="lazy" width="320" height="200" />
                    {tag && <span className={'chip tc-tile-tag ' + (tag[0] === 'vio' ? 'chip-blue' : 'chip-warn')}>{tag[1]}</span>}
                  </span>
                  <span className="tc-tile-name">{s.name}</span>
                  <span className="tc-tile-desc">{openId === s.id ? s.description : s.categoryName}</span>
                </button>
                <div className="tc-tile-foot">
                  <span className="tc-price">
                    <span className="tc-price-fig">{vnd(s.price)}</span>
                    <span className="tc-price-unit">mỗi {unit(s.unit)}</span>
                  </span>
                  {qty ? (
                    <span className="kh-qty">
                      <button type="button" onClick={() => changeQty(s, -1)} aria-label="Bớt một">−</button>
                      <span>{qty}</span>
                      <button type="button" onClick={() => changeQty(s, 1)} aria-label="Thêm một">+</button>
                    </span>
                  ) : (
                    <button type="button" className="btn btn-sm" onClick={() => changeQty(s, 1)} aria-label={'Thêm ' + s.name}>
                      <Icon name="plus" size={14} />Thêm
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Thanh giỏ dính dưới đáy, chỉ hiện khi giỏ có đồ */}
      {items.length > 0 && (
        <div className="tc-cartbar" role="region" aria-label="Giỏ của bạn">
          <span className="kh-grow">
            <span className="tc-cart-total"><b>{vnd(cart.total)}</b><span className="muted">{items.length} dịch vụ</span></span>
            <span className="xs muted">Giá tạm tính, chưa gồm phí giao nhận</span>
          </span>
          <Link to="/gio-hang" className="btn">Xem giỏ</Link>
          <Link to="/dat-lich" className="btn btn-primary">Chọn lịch lấy đồ</Link>
        </div>
      )}

      {toast}
    </div>
  );
}
