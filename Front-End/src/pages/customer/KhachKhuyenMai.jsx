import { useEffect, useState } from 'react';
import { Card, Flex, Input, Tag, Typography } from 'antd';
import Icon from '../../components/common/Icon';
import { Empty, ErrorBox } from '../../components/common/ui';
import { api } from '../../services/api';
import { date } from '../../utils/format';
import './KhachKhuyenMai.css';

// Bỏ dấu, viết thường để "giat chan" khớp "Giặt chăn"
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

// Số ngày từ hôm nay tới ngày d (chuỗi yyyy-mm-dd)
const daysTo = (d) => Math.round((new Date(d + 'T00:00') - new Date().setHours(0, 0, 0, 0)) / 86400000);

// Một phiếu: cuống ghi mức giảm, thân ghi tên, điều kiện, thời gian; dưới đáy là thanh thời gian còn lại / đếm ngược
function Phieu({ p }) {
  const start = daysTo(p.startDate), left = daysTo(p.endDate), soon = start > 0;
  const total = left - start + 1, pct = soon ? 0 : Math.round(((total - left - 1) / total) * 100);
  return (
    <div className={'km-wrap' + (soon ? ' km-soon' : left <= 7 ? ' km-hot' : '')}>
      <div className="km-ticket">
        <div className="km-stub"><small>GIẢM</small><b>{p.discount}%</b></div>
        <div className="km-body">
          <span className="km-name">{p.name}</span>
          <span className="km-meta">
            <span><Icon name="tag" size={13} />{p.kg ? `Đơn từ ${p.kg} kg` : 'Mọi đơn'}</span>
            <span><Icon name="clock" size={13} />{date(p.startDate)} – {date(p.endDate)}</span>
          </span>
          <span className="km-time">
            {soon ? `Bắt đầu sau ${start} ngày` : <><span className="km-bar"><i style={{ width: `${Math.max(pct, 4)}%` }} /></span>{left ? `Còn ${left} ngày` : 'Hết hôm nay'}</>}
          </span>
        </div>
      </div>
    </div>
  );
}

// Tra cứu khuyến mãi đang chạy và sắp chạy (không cần đăng nhập). Mã chọn ở bước đặt lịch
export default function KhachKhuyenMai() {
  const [promos, setPromos] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => { api.get('/api/promotions/public').then(setPromos).catch(e => { setError(e.message); setPromos([]); }); }, []);

  // Gõ số: các khuyến mãi đơn bấy nhiêu kg dùng được; gõ chữ: tìm theo tên
  const kg = /^\d+([.,]\d+)?$/.test(q.trim()) ? Number(q.trim().replace(',', '.')) : null;
  const found = (promos || []).filter(p => kg !== null ? !p.kg || p.kg <= kg : norm(p.name).includes(norm(q.trim())));
  const groups = [['Đang diễn ra', 'green', found.filter(p => daysTo(p.startDate) <= 0)],
    ['Sắp diễn ra', 'blue', found.filter(p => daysTo(p.startDate) > 0)]];
  return (
    <Flex vertical gap={18}>
      {/* Cùng kiểu ô tìm với trang Dịch vụ & bảng giá; lọc ngay khi gõ, bấm Tìm cũng được */}
      <Input.Search allowClear enterButton="Tìm" placeholder="Tên khuyến mãi hoặc số kg, vd: 12" aria-label="Tìm khuyến mãi"
        value={q} onChange={e => setQ(e.target.value)} onSearch={setQ} style={{ maxWidth: 560 }} />
      <ErrorBox text={error} />
      {promos && found.length === 0 && !error && <Card><Empty text={q ? (kg !== null ? `Chưa có khuyến mãi cho đơn ${q} kg.` : `Không có khuyến mãi khớp “${q}”.`) : 'Hiện chưa có chương trình khuyến mãi nào.'} /></Card>}
      {groups.map(([label, color, list]) => list.length > 0 && (
        <Flex key={label} vertical gap={10}>
          <Flex align="center" gap={8}>
            <Typography.Text strong style={{ fontSize: 15 }}>{label}</Typography.Text>
            <Tag color={color} bordered={false} style={{ borderRadius: 99 }}>{list.length}</Tag>
          </Flex>
          <div className="km-grid">{list.map(p => <Phieu key={p.id} p={p} />)}</div>
        </Flex>
      ))}
    </Flex>
  );
}
