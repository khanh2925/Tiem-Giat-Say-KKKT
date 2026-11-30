import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { App, Button, Card, Flex, Input, Tag, Typography, theme } from 'antd';
import Icon from '../../components/common/Icon';
import { Tabs, Loading, Empty, ErrorBox, Stepper } from '../../components/common/ui';
import { api, trackEvent } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { vnd, unit, stepOf } from '../../utils/format';
import ChiTietDichVu from './ChiTietDichVu';
import './TrangChu.css';

const { Text, Title } = Typography;

// Điểm giống nghĩa (0..1) từ tìm kiếm AI -> nhãn mức phù hợp
function matchLabel(score) {
  const level = score >= 0.65 ? 'Rất phù hợp' : score >= 0.55 ? 'Phù hợp' : 'Có thể phù hợp';
  return level + ' · ' + score.toFixed(2).replace('.', ',');
}

// Màn Dịch vụ & bảng giá (trang chủ khách): tìm theo nghĩa, danh mục, thêm vào giỏ
export default function TrangChu() {
  const { user } = useAuth();
  const me = user?.roleName === 'CUSTOMER' ? user : null;
  const navigate = useNavigate();
  const { message } = App.useApp();
  const { token } = theme.useToken();

  const [services, setServices] = useState([]);
  const [cats, setCats] = useState([]);
  const [promos, setPromos] = useState([]);
  const [rec, setRec] = useState(null);         // { trending } từ /api/recommendations (chỉ dùng danh sách, không dùng lời AI)
  const [cart, setCart] = useState(null);
  const [cat, setCat] = useState('ALL');        // 'ALL' = tất cả, 'REC' = hay dùng 7 ngày qua, hoặc id danh mục
  const [q, setQ] = useState('');
  const [results, setResults] = useState(null); // kết quả tìm theo nghĩa: [{ serviceId, score }]
  const [searching, setSearching] = useState(false);
  const [openId, setOpenId] = useState(null);   // dịch vụ đang mở hộp chi tiết
  const [busyIds, setBusyIds] = useState({});   // chặn bấm đúp gửi trùng request thêm/sửa cùng 1 dịch vụ
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Tải dịch vụ, danh mục, khuyến mãi
  useEffect(() => {
    Promise.all([api.get('/api/services'), api.get('/api/service-categories'), api.get('/api/promotions/active')])
      .then(([s, c, p]) => { setServices(s); setCats(c); setPromos(p); })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  // Dịch vụ hay dùng tải riêng vì có thể chậm
  useEffect(() => {
    api.get('/api/recommendations' + (me ? '?customerId=' + me.id : '')).then(setRec).catch(() => setRec({ trending: [] }));
  }, [me?.id]);

  // Giỏ của khách đã đăng nhập
  useEffect(() => {
    if (me) api.get(`/api/carts/${me.id}`).then(setCart).catch(() => {});
  }, [me?.id]);

  // Tìm theo nghĩa: GET /api/services/search?q= (xóa ô tìm thì quay về danh mục)
  async function search(text) {
    const query = text.trim();
    setQ(text);
    if (!query) return setResults(null);
    setSearching(true);
    try {
      setResults(await api.get('/api/services/search?q=' + encodeURIComponent(query) + '&topK=9'));
    } catch {
      message.error('Chưa tìm được, bạn thử lại sau nhé');
    }
    setSearching(false);
  }

  // Bấm vào dịch vụ: mở hộp chi tiết + đánh giá, ghi sự kiện xem cho phần gợi ý
  function openDetail(s) {
    trackEvent('VIEW_SERVICE', s.id, me?.id);
    setOpenId(s.id);
  }

  // Thêm/bớt 1 đơn vị trong giỏ. Chưa đăng nhập thì chuyển sang đăng nhập
  // Đặt số lượng 1 dịch vụ trong giỏ: 0 = bỏ khỏi giỏ, chưa có thì thêm; món tính theo cái làm tròn số nguyên
  async function setQty(s, q) {
    if (!me) return navigate('/khach/dang-nhap');
    if (busyIds[s.id]) return;
    const line = cart?.items.find(i => i.serviceId === s.id);
    const base = `/api/carts/${me.id}/items`;
    if (s.unit !== 'KG') q = Math.round(q);
    setBusyIds(prev => ({ ...prev, [s.id]: true }));
    try {
      if (q <= 0) { if (line) { await api.del(`${base}/${line.id}`); setCart(await api.get(`/api/carts/${me.id}`)); } }
      else if (!line) { setCart(await api.post(base, { serviceId: s.id, quantity: q })); message.success('Đã thêm ' + s.name + ' vào giỏ'); }
      else if (q !== line.quantity) setCart(await api.put(`${base}/${line.id}`, { serviceId: s.id, quantity: q }));
    } catch (e) {
      message.error(e.message);
    } finally {
      setBusyIds(prev => ({ ...prev, [s.id]: false }));
    }
  }

  if (loading) return <Loading />;
  if (error) return <ErrorBox text={error} />;

  // Chọn danh sách dịch vụ cần hiện + nhãn mức phù hợp trên mỗi thẻ (khi tìm theo nghĩa)
  const byId = Object.fromEntries(services.map(s => [s.id, s]));
  let shown = [], tags = {};
  if (results) {
    results.forEach(r => { if (byId[r.serviceId]) { shown.push(byId[r.serviceId]); tags[r.serviceId] = matchLabel(r.score); } });
  } else if (cat === 'PROMO') {
    shown = [];   // tab Khuyến mãi hiện thẻ khuyến mãi, không hiện dịch vụ
  } else if (cat === 'REC') {
    shown = (rec?.trending || []).map(t => byId[t.serviceId]).filter(Boolean);
  } else if (cat === 'ALL') {
    shown = services;
  } else {
    shown = services.filter(s => s.categoryId === cat);
  }
  const items = cart?.items || [];
  const qtyOf = (id) => items.find(l => l.serviceId === id)?.quantity || 0;
  // Tab danh mục (bỏ danh mục chưa có dịch vụ) + "Khuyến mãi" đứng đầu cho dễ thấy + "Hay dùng"
  const catTabs = [
    { key: 'ALL', label: 'Tất cả', count: services.length },
    ...(promos.length ? [{ key: 'PROMO', label: 'Khuyến mãi', count: promos.length }] : []),
    ...cats.map(c => ({ key: c.id, label: c.name, count: services.filter(s => s.categoryId === c.id).length })).filter(c => c.count),
    { key: 'REC', label: 'Hay dùng' }
  ];

  return (
    <Flex vertical gap={20} className="tc">
      {/* 1. Đầu trang: ô tìm theo nghĩa (tên trang đã có trên menu) */}
      <Flex gap={8} wrap>
        <Input.Search className="tc-search" allowClear enterButton="Tìm" loading={searching} placeholder="Tả đồ cần giặt, vd: áo ố vàng"
          value={q} onChange={e => setQ(e.target.value)} onSearch={search} aria-label="Tìm dịch vụ" />
        {/* Khách chưa đăng nhập mới cần tra đơn bằng SĐT; đã đăng nhập thì có "Đơn của tôi" */}
        {!me && <Button icon={<Icon name="search" size={16} />} onClick={() => navigate('/tra-cuu-don')}>Tra cứu đơn</Button>}
        {/* Máy tính đã có "Đặt lịch lấy đồ" trên menu, nút này chỉ hiện trên điện thoại */}
        <Button type="primary" className="tc-book" icon={<Icon name="clock" size={16} />} onClick={() => navigate('/dat-lich')}>Đặt lịch lấy đồ</Button>
      </Flex>

      {/* 2. Danh mục (hoặc đầu kết quả tìm) + lưới dịch vụ */}
      {results || searching ? (
        <Flex align="center" gap={12} wrap>
          <Title level={4} style={{ margin: 0 }}>{searching ? 'Đang tìm…' : `Kết quả cho “${q.trim()}”`}</Title>
          {!searching && <Text type="secondary">{shown.length} dịch vụ</Text>}
          <Button size="small" onClick={() => search('')}>Xóa tìm kiếm</Button>
        </Flex>
      ) : (
        <div className="tc-cats"><Tabs items={catTabs} value={cat} onChange={setCat} /></div>
      )}

      {/* Tab "Hay dùng" chờ số liệu thì hiện đang tải, đừng báo "chưa có dịch vụ" */}
      {!results && cat === 'REC' && !rec && <Loading />}
      {/* Tab Khuyến mãi: các chương trình đang chạy, điều kiện số kg, hạn dùng */}
      {!results && cat === 'PROMO' && (
        <div className="tc-grid">
          {promos.map(p => (
            <Card key={p.id} size="small">
              <Flex vertical gap={6}>
                <Tag color="green" bordered={false} style={{ alignSelf: 'flex-start', fontSize: 14, padding: '2px 10px' }}>Giảm {p.discount}%</Tag>
                <Text strong>{p.name}</Text>
                <Text type="secondary">{p.kg ? `Cho đơn từ ${p.kg} kg` : 'Áp dụng mọi đơn'} · đến hết {new Date(p.endDate).toLocaleDateString('vi-VN')}</Text>
                <Button type="primary" onClick={() => navigate('/dat-lich')} style={{ alignSelf: 'flex-start' }}>Đặt lịch lấy đồ</Button>
              </Flex>
            </Card>
          ))}
        </div>
      )}
      {shown.length === 0 && !searching && cat !== 'PROMO' && (results || cat !== 'REC' || rec) && (
        <Card><Empty text={(results ? `Không có dịch vụ nào khớp “${q.trim()}”. ` : 'Chưa có dịch vụ. ') + 'Thử gõ ngắn hơn, hoặc gọi hotline 0909 686 868 để tiệm báo giá riêng.'} /></Card>
      )}

      <div className="tc-grid">
        {shown.map(s => {
          const qty = qtyOf(s.id);
          return (
            <Card key={s.id} hoverable size="small" className="tc-tile" style={qty ? { borderColor: token.colorPrimary } : undefined}>
              <div className="tc-tile-view" role="button" tabIndex={0} aria-haspopup="dialog"
                onClick={() => openDetail(s)} onKeyDown={e => e.key === 'Enter' && openDetail(s)}>
                <img src={s.imageUrl} alt="" />
                <Flex vertical gap={2} align="flex-start">
                  <Text strong>{s.name}</Text>
                  <Text type="secondary" style={{ fontSize: 12.5 }}>{s.categoryName}</Text>
                  {tags[s.id] && <Tag color="purple" bordered={false}>{tags[s.id]}</Tag>}
                </Flex>
              </div>
              <div className="tc-tile-foot">
                <span><b className="tc-price">{vnd(s.price)}</b><Text type="secondary">/{unit(s.unit)}</Text></span>
                {qty ? <Stepper typing="blur" value={qty} step={stepOf(s.unit)} min={0} label={'Số lượng ' + s.name} onChange={v => setQty(s, v)} />
                  : <Button size="small" loading={!!busyIds[s.id]} icon={<Icon name="plus" size={14} />} onClick={() => setQty(s, 1)} aria-label={'Thêm ' + s.name}>Thêm</Button>}
              </div>
            </Card>
          );
        })}
      </div>

      {/* 3. Thanh giỏ dính dưới đáy, chỉ hiện khi giỏ có đồ */}
      {items.length > 0 && (
        <Card size="small" className="tc-cartbar" role="region" aria-label="Giỏ của bạn">
          <Flex align="center" gap={10}>
            <Flex vertical style={{ flex: 1, minWidth: 0 }}>
              <b>{items.length} dịch vụ · {vnd(cart.total)}</b>
              <Text type="secondary" className="tc-hint" style={{ fontSize: 12 }}>
                {promos[0] ? `Đơn từ ${promos[0].kg} kg giảm ${promos[0].discount}%, chọn ở bước đặt lịch` : 'Giá tạm tính, chưa gồm phí giao nhận'}
              </Text>
            </Flex>
            <Button className="tc-hint" onClick={() => navigate('/gio-hang')}>Xem giỏ</Button>
            <Button type="primary" className="btn-action" onClick={() => navigate('/dat-lich')}>Chọn lịch lấy đồ</Button>
          </Flex>
        </Card>
      )}

      {byId[openId] && (
        <ChiTietDichVu service={byId[openId]} qty={qtyOf(openId)} busy={!!busyIds[openId]} onChange={q => setQty(byId[openId], q)} onClose={() => setOpenId(null)} />
      )}
    </Flex>
  );
}
