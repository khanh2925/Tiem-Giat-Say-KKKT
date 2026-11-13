import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import { MdText } from '../../components/customer/ChatWidget';
import { SearchBox, Loading, Empty, ErrorBox, useToast } from '../../components/common/ui';
import { api, trackEvent } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { vnd, date } from '../../utils/format';
import { unit, TotalRow } from './KhachChung';
import './TrangChu.css';

const SAMPLES = ['vết bẩn khó tẩy', 'đồ đi tiệc cưới', 'mền dày mùa lạnh', 'giày đá banh', 'áo vest dính mực'];

// Điểm giống nghĩa (0..1) từ tìm kiếm AI -> nhãn mức phù hợp
function matchLabel(score) {
  const level = score >= 0.65 ? 'Rất phù hợp' : score >= 0.55 ? 'Phù hợp' : 'Có thể phù hợp';
  return level + ' · ' + score.toFixed(2).replace('.', ',');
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
    (rec?.trending || []).forEach(t => { if (byId[t.serviceId]) { shown.push(byId[t.serviceId]); tags[t.serviceId] = ['hot', `Hot · ${t.score} điểm`]; } });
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
      <section className="tc-hero" aria-label="Giới thiệu">
        <div>
          <h1>Giặt sạch, ủi phẳng, giao lại tận cửa.</h1>
          <p className="ink2">Tiệm tới lấy, cân và kiểm đồ rồi báo giá chính thức. Bạn trả tiền một lần khi nhận lại đồ.</p>
          <div className="tc-cta">
            <Link to="/dat-lich" className="btn btn-primary btn-lg">Đặt lịch lấy đồ</Link>
            <Link to="/tra-cuu-don" className="btn btn-lg">Tra cứu đơn</Link>
          </div>
        </div>
        {hero && <img src={hero} alt="Giỏ đồ vừa giặt xong tại tiệm" />}
      </section>

      {promos.length > 0 && (
        <section aria-label="Ưu đãi">
          <h2 className="section-title">Ưu đãi đang chạy</h2>
          <div className="tc-promos">
            {promos.map(p => (
              <div key={p.id} className="tc-promo">
                <span className="tc-off">−{p.discount}%</span>
                <span className="kh-grow"><span className="b">{p.name}</span><span className="small muted">Đơn từ {p.kg} kg · đến {date(p.endDate)}</span></span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="tc-main" aria-label="Dịch vụ và bảng giá">
        <nav className="tc-cats" aria-label="Loại dịch vụ">
          {[{ id: 'REC', name: 'Gợi ý cho bạn', n: 'AI' }, { id: 'ALL', name: 'Tất cả dịch vụ', n: services.length }, ...cats].map(c => {
            const n = c.n ?? services.filter(s => s.categoryId === c.id).length;
            if (n === 0) return null;
            const on = !results && cat === c.id;
            return (
              <button key={c.id} type="button" className={'tc-cat' + (on ? ' on' : '')} aria-pressed={on}
                onClick={() => { setCat(c.id); setResults(null); setQ(''); }}>
                <span>{c.name}</span><span className="muted">{n}</span>
              </button>
            );
          })}
        </nav>

        <div className="kh-stack">
          <div className="tc-head">
            <h2 className="section-title">{searching ? 'Đang tìm…' : title}</h2>
            {services.length > 0 && <span className="ink2">{shown.length} dịch vụ</span>}
            {results && <button type="button" className="btn btn-quiet btn-sm" onClick={() => search('')}>Xóa tìm kiếm</button>}
            <form className="tc-search" onSubmit={e => { e.preventDefault(); search(q); }}>
              <span className="chip chip-vio tc-ai">AI · tìm theo nghĩa</span>
              <SearchBox value={q} onChange={setQ} placeholder="Tả đồ của bạn: vết bẩn khó tẩy…" />
              <button type="submit" className="btn btn-primary" aria-label="Tìm"><Icon name="search" size={18} /></button>
            </form>
          </div>
          <div className="kh-picks tc-samples">
            <span className="small muted">Thử gõ:</span>
            {SAMPLES.map(x => <button key={x} type="button" className="kh-pick" onClick={() => search(x)}>{x}</button>)}
          </div>

          {results && <p className="small ink2">Gemini đổi câu bạn gõ thành vector rồi so với từng dịch vụ trong kho. Dịch vụ giống nghĩa nhất đứng đầu, không cần trùng chữ.</p>}

          {!results && cat === 'REC' && (
            <div className="card tc-rec">
              <span className="tc-rec-ico"><Icon name="sparkle" size={18} /></span>
              <div className="kh-grow">
                {rec ? <MdText text={rec.message || 'Chưa có gợi ý, bạn xem cả bảng giá nhé.'} /> : <p className="muted">AI đang viết gợi ý cho bạn…</p>}
                <p className="small muted">Lời mời do Gemini viết từ số liệu thật 7 ngày qua. Điểm: xem 1, thêm giỏ 3, đặt đơn 5.</p>
              </div>
            </div>
          )}

          {shown.length === 0 && !searching && (
            <div className="card">
              <Empty text={(results ? `Không có dịch vụ nào khớp “${q.trim()}”. ` : 'Chưa có dịch vụ. ') + 'Thử gõ ngắn hơn, hoặc gọi hotline 0909 686 868 để tiệm báo giá riêng.'} />
            </div>
          )}

          <div className="tc-grid">
            {shown.map((s, i) => {
              const qty = items.find(l => l.serviceId === s.id)?.quantity || 0;
              const tag = tags[s.id];
              return (
                <div key={s.id} className={'tc-tile' + (qty || (results && i === 0) ? ' pick' : '')}>
                  <button type="button" className="tc-tile-view" onClick={() => toggleOpen(s)} aria-expanded={openId === s.id}>
                    <img src={s.imageUrl} alt="" />
                    <span className="kh-grow">
                      <span className="b">{s.name}</span>
                      <span className="small muted">{s.categoryName}</span>
                      {tag && <span className={'chip tc-' + tag[0]}>{tag[1]}</span>}
                      {openId === s.id && <span className="small ink2">{s.description}</span>}
                    </span>
                  </button>
                  <div className="tc-tile-foot">
                    <span className="tc-price">{vnd(s.price)}/{unit(s.unit)}</span>
                    {qty ? (
                      <span className="kh-qty">
                        <button type="button" onClick={() => changeQty(s, -1)} aria-label="Bớt một">−</button>
                        <span>{qty}</span>
                        <button type="button" onClick={() => changeQty(s, 1)} aria-label="Thêm một">+</button>
                      </span>
                    ) : (
                      <button type="button" className="btn btn-sm" onClick={() => changeQty(s, 1)} aria-label={'Thêm ' + s.name}>Thêm</button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <aside className="card kh-card kh-aside tc-cart" aria-label="Giỏ của bạn">
          <h2 className="section-title">Giỏ của bạn</h2>
          {!me && <p className="ink2">Đăng nhập để thêm dịch vụ vào giỏ và đặt lịch. <Link to="/khach/dang-nhap">Đăng nhập</Link></p>}
          {me && items.length === 0 && <p className="ink2">Giỏ trống. Chọn dịch vụ bên trái; số kg là ước tính, tiệm cân lại khi nhận đồ.</p>}
          {items.length > 0 && (
            <>
              <div>
                {items.map(l => (
                  <div key={l.id} className="kh-line">
                    <span className="kh-grow">
                      <strong>{l.serviceName}</strong>
                      <span className="small muted">{l.quantity} {unit(l.unit)} × {vnd(l.unitPrice)}</span>
                    </span>
                    <strong>{vnd(l.subtotal)}</strong>
                  </div>
                ))}
              </div>
              <TotalRow amount={cart.total} tentative />
              <p className="xs muted">Chưa gồm phí giao nhận.</p>
              <Link to="/dat-lich" className="btn btn-primary btn-lg btn-wide">Chọn lịch lấy đồ</Link>
              <Link to="/gio-hang" className="btn btn-wide">Sửa giỏ</Link>
            </>
          )}
        </aside>
      </section>

      {toast}
    </div>
  );
}
