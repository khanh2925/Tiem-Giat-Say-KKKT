import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, App, Button, Card, Flex, Image, List, Popconfirm, Tag, Typography } from 'antd';
import Icon from '../../components/common/Icon';
import { Loading, Empty, ErrorBox, TotalRow, Stepper } from '../../components/common/ui';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { vnd, unit, stepOf, QTY } from '../../utils/format';
import './KhachTrang.css';

const { Text } = Typography;

// Màn Giỏ dịch vụ: sửa số lượng, xóa, xem tổng tạm tính rồi sang đặt lịch
export default function GioHang() {
  const { user } = useAuth();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [cart, setCart] = useState(null);
  const [images, setImages] = useState({});   // serviceId -> ảnh (giỏ không trả ảnh nên lấy từ danh sách dịch vụ)
  const [error, setError] = useState('');
  const base = `/api/carts/${user.id}`;

  useEffect(() => {
    api.get(base).then(setCart).catch(e => setError(e.message));
    api.get('/api/services').then(list => setImages(Object.fromEntries(list.map(s => [s.id, s.imageUrl])))).catch(() => {});
  }, [base]);

  // Đổi số lượng 1 dòng (PUT): Stepper đã chuẩn hoá theo QTY
  async function setQty(line, quantity) {
    const minQty = QTY[line.unit === 'KG' ? 'KG' : 'ITEM'].min;
    if (quantity < minQty || quantity === line.quantity) return;
    try { setCart(await api.put(`${base}/items/${line.id}`, { serviceId: line.serviceId, quantity })); }
    catch (e) { message.error(e.message); }
  }

  // Xóa 1 dòng rồi tải lại giỏ
  async function remove(line) {
    try { await api.del(`${base}/items/${line.id}`); setCart(await api.get(base)); }
    catch (e) { message.error(e.message); }
  }

  if (error) return <ErrorBox text={error} />;
  if (!cart) return <Loading />;

  const items = cart.items;
  const addMore = <Button size="small" icon={<Icon name="plus" size={14} />} onClick={() => navigate('/')}>Thêm dịch vụ</Button>;
  if (items.length === 0) {
    return <Card title="Giỏ dịch vụ"><Empty text="Giỏ đang trống."><Button type="primary" onClick={() => navigate('/')}>Chọn dịch vụ</Button></Empty></Card>;
  }

  // Tổng khối lượng / số món (làm tròn 1 chữ số thập phân tránh lỗi float IEEE-754)
  const kg = Math.round(items.filter(l => l.unit === 'KG').reduce((sum, l) => sum + l.quantity, 0) * 10) / 10;
  const pieces = items.filter(l => l.unit !== 'KG').reduce((sum, l) => sum + l.quantity, 0);
  const sub = [kg && kg + ' kg', pieces && pieces + ' món'].filter(Boolean).join(', ');

  return (
    <div className="kh-main kh-fill">
      <Card className="kh-pane" title={<>Giỏ dịch vụ <Text type="secondary" style={{ fontWeight: 400 }}>· {sub}</Text></>} extra={addMore}>
        <List dataSource={items} renderItem={l => (
          <List.Item>
            <Flex gap={12} align="center" wrap style={{ width: '100%' }}>
              {images[l.serviceId] && <Image src={images[l.serviceId]} width={56} height={56} preview={false} style={{ objectFit: 'cover', borderRadius: 8 }} />}
              <Flex vertical style={{ flex: '1 1 160px', minWidth: 0 }}>
                <Flex align="center" gap={6} wrap>
                  <Text strong>{l.serviceName}</Text>
                  {l.isActive === false && <Tag color="warning">Tạm ngưng, bỏ ra để đặt</Tag>}
                </Flex>
                <Text type="secondary">{vnd(l.unitPrice)}/{unit(l.unit)}</Text>
              </Flex>
              <Flex gap={10} align="center" style={{ marginLeft: 'auto' }}>
                <Stepper typing="blur" value={l.quantity} step={stepOf(l.unit)} min={QTY[l.unit === 'KG' ? 'KG' : 'ITEM'].min} unit={unit(l.unit)} rawUnit={l.unit} label={`Số lượng ${l.serviceName}`} onChange={v => setQty(l, v)} />
                <b style={{ minWidth: 84, textAlign: 'right' }}>{vnd(l.subtotal)}</b>
                <Popconfirm title={`Xóa ${l.serviceName} khỏi giỏ?`} okText="Xóa" cancelText="Hủy" onConfirm={() => remove(l)}>
                  <Button danger aria-label={'Xóa ' + l.serviceName} icon={<Icon name="trash" size={16} />} />
                </Popconfirm>
              </Flex>
            </Flex>
          </List.Item>
        )} />
      </Card>

      {/* Tóm tắt: tổng tạm tính + nút sang đặt lịch ở đáy khung */}
      <Card className="kh-pane" title="Tóm tắt" styles={{ body: { display: 'flex', flexDirection: 'column', gap: 10 } }}>
        {items.some(l => l.isActive === false) && <Alert type="warning" showIcon message="Có dịch vụ tạm ngưng, hãy bỏ ra khỏi giỏ để đặt." />}
        <TotalRow amount={cart.total} tentative />
        <Button type="primary" size="large" block className="btn-action" style={{ marginTop: 'auto' }}
          disabled={items.some(l => l.isActive === false)} onClick={() => navigate('/dat-lich')}>
          Đặt lịch lấy đồ <Icon name="next" size={18} />
        </Button>
        <Text type="secondary" className="kh-fab-gap" style={{ fontSize: 12 }}>Chưa gồm phí giao nhận.</Text>
      </Card>
    </div>
  );
}
