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
      {/* 1. Giới thiệu + ưu đãi */}
      <section className="tc-hero card" aria-label="Giới thiệu">
        <div className="tc-hero-text">
          <h1>Giặt sạch, ủi phẳng, giao lại tận cửa.</h1>
          <p className="ink2">Tiệm tới lấy, cân và kiểm đồ rồi báo giá chính thức. Bạn trả tiền một lần khi nhận lại đồ.</p>
          <div className="tc-cta">
            <Link to="/dat-lich" className="btn btn-action btn-lg">
              <Icon name="clock" size={18} />Đặt lịch lấy đồ
            </Link>
            <Link to="/tra-cuu-don" className="btn btn-secondary btn-lg">
              <Icon name="search" size={16} />Tra cứu đơn
            </Link>
          </div>
          {promos.map(p => (
            <p key={p.id} className="tc-promo">
              <span className="chip chip-blue">−{p.discount}%</span>
              <span><b>{p.name}</b> <span className="muted">· đơn từ {p.kg} kg · đến {date(p.endDate)}</span></span>
            </p>
          ))}
        </div>
        {hero && <img src={hero} alt="Giỏ đồ vừa giặt xong tại tiệm" />}
      </section>

      {/* 2. Tìm theo nghĩa bằng AI */}
      <section className="tc-find card" aria-label="Tìm dịch vụ">
        <div className="row">
          <h2>Bạn cần giặt gì?</h2>
          <span className="chip chip-vio">AI · tìm theo nghĩa</span>
        </div>
        <form className="tc-search" onSubmit={e => { e.preventDefault(); search(q); }}>
          <SearchBox value={q} onChange={setQ} placeholder="Tả đồ của bạn, vd: áo trắng bị ố vàng…" />
          <button type="submit" className="btn btn-primary">Tìm</button>
        </form>
        <div className="kh-picks">
          <span className="small muted">Thử:</span>
          {SAMPLES.map(x => <button key={x} type="button" className="kh-pick" onClick={() => search(x)}>{x}</button>)}
        </div>
      </section>

      {/* 3. Danh mục + lưới dịch vụ */}
      <section className="kh-stack" aria-label="Dịch vụ và bảng giá">
        <div className="tc-head">
          <h2>{searching ? 'Đang tìm…' : title}</h2>
          {services.length > 0 && !searching && (cat !== 'REC' || rec || results) && <span className="muted">{shown.length} dịch vụ</span>}
          {results && <button type="button" className="btn btn-sm" onClick={() => search('')}>Xóa tìm kiếm</button>}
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

        {results && <p className="small ink2">Gemini so nghĩa câu bạn gõ với từng dịch vụ, dịch vụ giống nghĩa nhất đứng đầu, không cần trùng chữ.</p>}

        {!results && cat === 'REC' && (
          <div className="tc-rec">
            <Icon name="sparkle" size={18} />
            <div>
              {rec ? <MdText text={rec.message || 'Chưa có gợi ý, bạn xem cả bảng giá nhé.'} /> : <p className="muted">AI đang viết gợi ý cho bạn…</p>}
              <p className="xs muted">Gợi ý theo lượt xem, thêm giỏ và đặt đơn trong 7 ngày qua.</p>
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
                  <img src={s.imageUrl} alt="" />
                  <span className="b">{s.name}</span>
                  <span className="small muted">{openId === s.id ? s.description : s.categoryName}</span>
                  {tag && <span className={'chip ' + (tag[0] === 'vio' ? 'chip-vio' : 'chip-warn')}>{tag[1]}</span>}
                </button>
                <div className="tc-tile-foot">
                  <span className="tc-price">{vnd(s.price)}<span className="small muted">/{unit(s.unit)}</span></span>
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
            <b>{items.length} dịch vụ · {vnd(cart.total)}</b>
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
