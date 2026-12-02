import { useEffect, useState } from 'react';
import { Button, Flex, Image, List, Rate, Tag, Typography } from 'antd';
import Icon from '../../components/common/Icon';
import { Modal, Stepper } from '../../components/common/ui';
import { api } from '../../services/api';
import { vnd, date, unit, stepOf } from '../../utils/format';

const { Text } = Typography;

// "Nguyễn Văn An" -> "N. V. An": đánh giá công khai nên chỉ giữ tên gọi
const shortName = (name = '') => {
  const w = name.trim().split(/\s+/);
  return w.map((x, i) => (i < w.length - 1 ? x[0] + '.' : x)).join(' ') || 'Khách';
};

// Hộp chi tiết dịch vụ: ảnh, mô tả, giá, thêm vào giỏ và đánh giá của khách đã dùng
export default function ChiTietDichVu({ service: s, qty, busy, onChange, onClose }) {
  const [reviews, setReviews] = useState(null);
  const [filterStar, setFilterStar] = useState(0);

  useEffect(() => {
    setFilterStar(0);
    api.get(`/api/reviews/service/${s.id}`).then(setReviews).catch(() => setReviews([]));
  }, [s.id]);

  const avg = reviews?.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;
  const filteredReviews = reviews
    ? (filterStar ? reviews.filter(r => r.rating === filterStar) : reviews)
    : [];

  const starFilters = [
    { label: 'Tất cả', val: 0 },
    { label: '5★', val: 5 },
    { label: '4★', val: 4 },
    { label: '3★', val: 3 },
    { label: '2★', val: 2 },
    { label: '1★', val: 1 },
  ];

  return (
    <Modal title={s.name} onClose={onClose} width={460}>
      {s.imageUrl && <Image src={s.imageUrl} width="100%" height={200} style={{ objectFit: 'cover', borderRadius: 8 }} />}
      <div>{s.categoryName && <Tag>{s.categoryName}</Tag>}{s.description}</div>

      {/* Giá + thêm vào giỏ trên 1 hàng */}
      <Flex align="center" gap={12}>
        <span style={{ flex: 1 }}><b style={{ fontSize: 20 }}>{vnd(s.price)}</b><Text type="secondary">/{unit(s.unit)}</Text></span>
        {qty ? <Stepper typing="blur" value={qty} step={stepOf(s.unit)} unit={unit(s.unit)} rawUnit={s.unit} min={0} label={'Số lượng ' + s.name} onChange={onChange} />
          : <Button type="primary" loading={busy} icon={<Icon name="plus" size={16} />} onClick={() => onChange(1)}>Thêm vào giỏ</Button>}
      </Flex>

      {/* Đánh giá: lấy từ các đơn đã hoàn tất có dùng dịch vụ này */}
      <Flex align="center" gap={8} wrap style={{ borderTop: '1px solid #E2E7EE', paddingTop: 14 }}>
        <b>Đánh giá</b>
        {reviews?.length > 0 && <><Rate disabled allowHalf value={Math.round(avg * 2) / 2} style={{ fontSize: 14 }} /><b>{avg.toFixed(1).replace('.', ',')}</b><Text type="secondary">· {reviews.length} lượt</Text></>}
      </Flex>
      {reviews?.length > 0 && (
        <Flex gap={6} wrap style={{ marginTop: 8 }}>
          {starFilters.map(f => (
            <Tag.CheckableTag
              key={f.val}
              checked={filterStar === f.val}
              onChange={() => setFilterStar(f.val)}
            >
              {f.label}
            </Tag.CheckableTag>
          ))}
        </Flex>
      )}
      <List loading={!reviews} dataSource={filteredReviews} locale={{ emptyText: filterStar ? `Chưa có đánh giá ${filterStar}★ nào.` : 'Chưa có đánh giá cho dịch vụ này.' }} renderItem={r => (
        <List.Item style={{ display: 'block' }}>
          <Flex align="center" gap={8}>
            <Rate disabled value={r.rating} style={{ fontSize: 13 }} />
            <b>{shortName(r.customerName)}</b>
            <Text type="secondary" style={{ marginLeft: 'auto', fontSize: 12 }}>{date(r.createdAt)}</Text>
          </Flex>
          {r.comment && <div>{r.comment}</div>}
          {r.serviceSummary && <Text type="secondary" style={{ fontSize: 12 }}>Đơn gồm: {r.serviceSummary}</Text>}
        </List.Item>
      )} />
    </Modal>
  );
}
