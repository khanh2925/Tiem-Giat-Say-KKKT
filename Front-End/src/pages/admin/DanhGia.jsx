import { useEffect, useState } from 'react';
import { App, Avatar, Badge, Button, Card, Col, Divider, Flex, List, Menu, Popconfirm, Progress, Rate, Row, Select, Statistic, Tag, Typography, theme } from 'antd';
import { api } from '../../services/api';
import Icon from '../../components/common/Icon';
import { PageHeader, SearchBox, ErrorBox } from '../../components/common/ui';
import { orderCode, date } from '../../utils/format';

// Đánh giá của khách: top 5 dịch vụ tốt nhất / cần cải thiện ở trên; điểm TB + lọc sao bên trái, danh sách bên phải; ẩn đánh giá vi phạm (UC18)
export default function DanhGia() {
  const { message } = App.useApp();
  const { token } = theme.useToken();
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({ bestServices: [], needImprovementServices: [] });
  const [keyword, setKeyword] = useState('');
  const [serviceName, setServiceName] = useState(null);
  const [star, setStar] = useState(0);       // 0 = mọi số sao
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = () => api.get('/api/reviews/service-stats').then(setStats).catch(() => {});
  const load = () => Promise.all([
    api.get('/api/reviews').then(setReviews),
    api.get('/api/reviews/service-stats').then(setStats)
  ]).catch(e => { setError(e.message); return false; }).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  // Ẩn đánh giá vi phạm (khách khác không thấy nữa), bấm lần nữa thì hiện lại và cập nhật lại thống kê
  const toggleHidden = (r) => api.put(`/api/reviews/${r.id}/toggle-hidden`)
    .then(updated => {
      setReviews(reviews.map(x => (x.id === r.id ? updated : x)));
      message.success(updated.hidden ? 'Đã ẩn đánh giá' : 'Đã hiện lại đánh giá');
      loadStats();
    })
    .catch(e => message.error(e.message));

  const toggleServiceFilter = (name) => setServiceName(prev => (prev === name ? null : name));

  // Danh sách dịch vụ xuất hiện trong các đánh giá để lọc
  const serviceOptions = [...new Set(reviews.flatMap(r => (r.serviceSummary ? r.serviceSummary.split(', ') : [])))]
    .sort((a, b) => a.localeCompare(b, 'vi'))
    .map(name => ({ value: name, label: name }));

  // Phạm vi đánh giá theo dịch vụ đang chọn (không chọn = toàn bộ)
  const scopedReviews = serviceName
    ? reviews.filter(r => r.serviceSummary?.split(', ').includes(serviceName))
    : reviews;

  // Thống kê chỉ tính đánh giá đang hiện trong phạm vi dịch vụ đang chọn
  const visible = scopedReviews.filter(r => !r.hidden);
  const avg = visible.length ? visible.reduce((s, r) => s + r.rating, 0) / visible.length : 0;
  const countOf = (n) => visible.filter(r => r.rating === n).length;
  const maxCount = Math.max(1, ...[1, 2, 3, 4, 5].map(countOf));

  // Lọc tiếp theo số sao và từ khóa (tên khách, mã đơn, nội dung, dịch vụ)
  const kw = keyword.trim().toLowerCase();
  const shown = scopedReviews.filter(r => (!star || r.rating === star) &&
    (!kw || [r.customerName, orderCode(r.orderId), r.comment, r.serviceSummary].some(t => t?.toLowerCase().includes(kw))));

  return (
    <div className="page">
      <PageHeader title="Đánh giá" onRefresh={load}>
        <Select allowClear showSearch placeholder="Tất cả dịch vụ" value={serviceName} onChange={v => setServiceName(v ?? null)}
          options={serviceOptions} style={{ width: 220 }} />
        {serviceName && <Button onClick={() => setServiceName(null)}>Bỏ lọc dịch vụ</Button>}
        <SearchBox value={keyword} onChange={setKeyword} placeholder="Tên khách, mã đơn, dịch vụ, nội dung" />
      </PageHeader>

      {/* 2 bảng xếp hạng song song: Top 5 tốt nhất & Top 5 cần cải thiện */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <ServiceRankCard
            title="Top 5 dịch vụ đánh giá tốt nhất"
            subtitle="Từ 4.0 sao trở lên"
            items={stats.bestServices || []}
            selectedService={serviceName}
            onSelect={toggleServiceFilter}
            emptyText="Chưa có dịch vụ nào đạt từ 4.0 sao trở lên."
            variant="best"
          />
        </Col>
        <Col xs={24} lg={12}>
          <ServiceRankCard
            title="Top 5 dịch vụ cần cải thiện"
            subtitle="Dưới 3.5 sao hoặc có đánh giá 1–2 sao"
            items={stats.needImprovementServices || []}
            selectedService={serviceName}
            onSelect={toggleServiceFilter}
            emptyText="Tuyệt vời! Hiện chưa có dịch vụ nào dưới ngưỡng chất lượng."
            variant="improve"
          />
        </Col>
      </Row>

      <Flex gap={20} style={{ minHeight: 460 }}>
        {/* Điểm trung bình + phân bố sao (bấm 1 dòng để lọc, bấm lại để bỏ lọc) */}
        <Card title="Điểm trung bình" size="small" style={{ width: 300, flex: 'none', display: 'flex', flexDirection: 'column' }}
          styles={{ body: { flex: 1, overflowY: 'auto' } }}>
          <Statistic value={avg.toFixed(1)} suffix="/5" valueStyle={{ fontSize: 34, fontWeight: 700 }} />
          <Rate disabled value={Math.round(avg)} style={{ fontSize: 18 }} />
          <div><Typography.Text type="secondary">{visible.length} lượt đánh giá{reviews.length > visible.length ? ` · ${reviews.length - visible.length} đã ẩn` : ''}</Typography.Text></div>
          <Divider style={{ margin: '14px 0 6px' }} />
          <Menu mode="inline" selectedKeys={[String(star)]} style={{ border: 0 }} onClick={({ key }) => setStar(Number(key) === star ? 0 : Number(key))}
            items={[{ key: '0', label: 'Mọi số sao' }, ...[5, 4, 3, 2, 1].map(n => ({
              key: String(n),
              label: <Flex align="center" gap={10}>
                <span style={{ width: 34 }}>{n} sao</span>
                <Progress percent={countOf(n) * 100 / maxCount} showInfo={false} size="small" style={{ flex: 1, margin: 0 }} />
                <Badge count={countOf(n)} showZero color="#E2E7EE" style={{ color: '#4B5565' }} />
              </Flex>
            }))]} />
        </Card>

        {/* Danh sách đánh giá, cuộn trong khung */}
        <Card style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }} styles={{ body: { flex: 1, overflowY: 'auto', padding: '4px 20px' } }}>
          <List loading={loading} dataSource={shown} locale={{ emptyText: error ? <ErrorBox text={error} /> : 'Chưa có đánh giá nào khớp.' }}
            renderItem={r => (
              <List.Item style={{ opacity: r.hidden ? 0.55 : 1 }} actions={[r.hidden
                ? <Button key="h" size="small" onClick={() => toggleHidden(r)}>Hiện lại</Button>
                : <Popconfirm key="h" title={`Ẩn đánh giá của ${r.customerName}?`} description="Khách khác sẽ không thấy đánh giá này nữa." onConfirm={() => toggleHidden(r)}>
                    <Button size="small">Ẩn</Button>
                  </Popconfirm>]}>
                <List.Item.Meta
                  avatar={<Avatar shape="square" size={40} style={{ background: '#EEF4FC', color: token.colorPrimary }} icon={<Icon name="star" size={20} />} />}
                  title={<Flex align="center" gap={10} wrap>
                    <span>{r.customerName}</span>
                    <Rate disabled value={r.rating} style={{ fontSize: 14, color: r.rating <= 2 ? token.colorError : undefined }} />
                    {r.hidden && <Tag color="warning">Đã ẩn</Tag>}
                  </Flex>}
                  description={<Flex vertical gap={6}>
                    <Flex align="center" gap={8} wrap style={{ fontSize: 12.5 }}>
                      <span className="mono">{orderCode(r.orderId)}</span><span>{date(r.createdAt)}</span>
                      {r.serviceSummary && <Tag>{r.serviceSummary}</Tag>}
                    </Flex>
                    <Typography.Text>{r.comment || <Typography.Text type="secondary" italic>Khách không để lại lời nhắn.</Typography.Text>}</Typography.Text>
                  </Flex>} />
              </List.Item>
            )} />
        </Card>
      </Flex>
    </div>
  );
}

function ServiceRankCard({ title, subtitle, items, selectedService, onSelect, emptyText, variant }) {
  const isImprove = variant === 'improve';
  const accentColor = isImprove ? '#CF1322' : '#389E0D';
  const activeBg = isImprove ? '#FFF2F0' : '#F6FFED';
  const activeBorder = isImprove ? '#FFCCC7' : '#B7EB8F';

  return (
    <Card
      size="small"
      title={(
        <Flex justify="space-between" align="center" wrap gap={8}>
          <Typography.Text strong style={{ color: accentColor }}>{title}</Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 12, fontWeight: 400 }}>{subtitle}</Typography.Text>
        </Flex>
      )}
      style={{ height: '100%' }}
    >
      {items.length === 0 ? (
        <Typography.Text type={isImprove ? 'success' : 'secondary'} style={{ display: 'block', padding: '8px 0' }}>
          {emptyText}
        </Typography.Text>
      ) : (
        <Flex vertical gap={8}>
          {items.map((item, idx) => {
            const active = selectedService === item.serviceName;
            return (
              <Flex
                key={item.serviceId ?? item.serviceName}
                align="center"
                justify="space-between"
                gap={10}
                onClick={() => onSelect(item.serviceName)}
                role="button"
                tabIndex={0}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(item.serviceName); } }}
                style={{
                  padding: '8px 10px',
                  borderRadius: 8,
                  cursor: 'pointer',
                  background: active ? activeBg : '#FAFAFA',
                  border: `1px solid ${active ? activeBorder : '#F0F0F0'}`,
                  transition: 'all 0.15s ease'
                }}
              >
                <Flex align="center" gap={10} style={{ minWidth: 0, flex: 1 }}>
                  <Badge count={idx + 1} color={isImprove ? '#FF4D4F' : '#52C41A'} />
                  <Typography.Text strong ellipsis style={{ flex: 1 }}>
                    {item.serviceName}
                  </Typography.Text>
                  {active && <Tag color={isImprove ? 'error' : 'success'} style={{ margin: 0 }}>Đang lọc</Tag>}
                </Flex>

                <Flex align="center" gap={8} wrap={false}>
                  {isImprove && item.lowReviews > 0 && (
                    <Tag color="error" style={{ margin: 0, fontWeight: 600 }}>
                      {item.lowReviews} lượt 1–2★
                    </Tag>
                  )}
                  <Typography.Text strong style={{ color: accentColor }}>
                    {Number(item.avgRating).toFixed(1)}/5 ★
                  </Typography.Text>
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    ({item.totalReviews} lượt)
                  </Typography.Text>
                </Flex>
              </Flex>
            );
          })}
        </Flex>
      )}
    </Card>
  );
}
