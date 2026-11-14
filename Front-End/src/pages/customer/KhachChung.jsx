import Icon from '../../components/common/Icon';
import StatusChip from '../../components/common/StatusChip';
import { vnd, orderCode, dateTime } from '../../utils/format';
import './KhachTrang.css';

// Mảnh giao diện dùng chung cho các màn khách, để 8 màn cùng một kiểu.

export const UNIT = { KG: 'kg', ITEM: 'món' };
export const unit = (u) => UNIT[u] || u;

// Hàng sao chỉ để xem
export function StarRow({ n, size = 14 }) {
  return (
    <span className="row" style={{ gap: 2 }} aria-label={n + ' sao'}>
      {[1, 2, 3, 4, 5].map(i => <span key={i} className={'kh-star-sm' + (i <= Math.round(n) ? ' on' : '')}><Icon name="star" size={size} /></span>)}
    </span>
  );
}

// Tiêu đề thẻ: tên + dòng mô tả + nút bên phải
export function CardTitle({ title, sub, children }) {
  return (
    <div className="kh-top">
      <div className="spacer">
        <h2 className="section-title">{title}</h2>
        {sub && <p className="small muted">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

// Dòng tổng tiền. Giá tạm tính thì có nhãn và chú thích tiệm cân lại
export function TotalRow({ label = 'Tổng', amount, tentative }) {
  return (
    <>
      <div className="kh-total">
        <span className="b">{label}</span>
        {tentative && <span className="chip st-pending">Giá tạm tính</span>}
        <span className="spacer" />
        <strong className="kh-big">{vnd(amount)}</strong>
      </div>
      {tentative && <p className="xs muted">* Tiệm sẽ cân đồ thực tế khi nhận và chụp ảnh xác nhận trước khi giặt.</p>}
    </>
  );
}

// Nút quay lại danh sách (chỉ hiện trên điện thoại)
export function BackButton({ label, onClick }) {
  return <button type="button" className="btn btn-sm kh-back" onClick={onClick}><Icon name="back" size={16} />{label}</button>;
}

const STEPS = ['Đã đặt lịch', 'Đã nhận đồ', 'Đang giặt', 'Sẵn sàng giao', 'Hoàn tất'];
// Trạng thái -> bước hiện tại trên thanh tiến trình (5 = xong hết); đơn hủy / giao thất bại thì không có
const STEP_OF = { PENDING: 0, PENDING_PAYMENT: 1, PROCESSING: 2, READY_FOR_PICKUP: 3, DELIVERING: 3, SHIPPED: 4, COMPLETED: 5 };
// Câu thông báo lớn theo trạng thái
const HEADLINE = {
  PENDING: ['Tiệm đã nhận lịch của bạn', 'Shipper sẽ tới lấy đồ theo lịch hẹn và gọi trước khi tới.'],
  PENDING_PAYMENT: ['Tiệm đã nhận đồ', 'Tiệm đang cân, đếm và chụp ảnh đồ để chốt giá chính thức. Bạn trả tiền khi nhận lại đồ.'],
  PROCESSING: ['Đồ của bạn đang được giặt', 'Tiệm sẽ báo khi đồ sẵn sàng giao lại.'],
  READY_FOR_PICKUP: ['Đồ đã giặt xong', 'Tiệm sẽ giao lại cho bạn hoặc bạn ghé quầy nhận.'],
  DELIVERING: ['Shipper đang giao đồ cho bạn', 'Shipper sẽ gọi trước khi tới.'],
  SHIPPED: ['Đã giao đồ', 'Bạn chuyển khoản cho tiệm theo tổng tiền bên dưới để hoàn tất đơn.'],
  COMPLETED: ['Đơn đã hoàn thành', 'Cảm ơn bạn đã dùng dịch vụ!'],
  FAILED: ['Giao không thành công', 'Đồ đã mang về tiệm, tiệm sẽ gọi hẹn ca giao lại. Giao hụt lần 2 thì bạn tới quầy nhận.'],
  CANCELLED: ['Đơn đã hủy', 'Đơn này không còn được xử lý.']
};

// Thẻ đầu đơn: mã, trạng thái, nút (children), câu thông báo, tiến trình
export function OrderSummary({ order, children }) {
  const step = STEP_OF[order.status];
  let [headline, sub] = HEADLINE[order.status] || [order.status, ''];
  // Đơn tự mang tới tiệm thì không có shipper tới lấy
  if (order.status === 'PENDING' && !order.isPickup) sub = 'Bạn mang đồ tới tiệm theo giờ đã hẹn, tiệm sẽ cân và chốt giá khi nhận.';
  // Giặt xong: giao tận nhà hay tự tới lấy
  if (order.status === 'READY_FOR_PICKUP') sub = order.isDelivery && order.receiverStreet ? 'Shipper sẽ giao theo giờ hẹn và gọi trước khi tới.' : 'Bạn ghé quầy nhận đồ và trả tiền.';
  // Mốc thời gian có trong dữ liệu: ngày nhận đồ, ngày trả đồ
  const stepTime = ['', dateTime(order.receivedDate), '', '', dateTime(order.returnedDate)];
  return (
    <div className="card kh-card">
      <div className="kh-top">
        <span className="kh-id">{orderCode(order.id)}</span>
        <StatusChip status={order.status} />
        <span className="spacer" />
        {children}
      </div>
      <div>
        <h2>{headline}</h2>
        <p className="small ink2">{sub}</p>
      </div>
      {step !== undefined && (
        <ol className="kh-steps" aria-label="Tiến trình">
          {STEPS.map((label, i) => (
            <li key={label} className={i < step ? 'done' : i === step ? 'now' : ''}>
              <span className="track"><span className="dot" /><span className="bar" /></span>
              <span>{label}</span>
              <span className="xs muted">{stepTime[i]}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

// Thẻ món đã gửi + phí + tổng. Đơn chưa cân (PENDING) thì là giá tạm tính
export function OrderItems({ order, paid, title = 'Đồ đã gửi', children }) {
  return (
    <div className="card kh-card">
      {typeof title === 'string' ? <h2 className="section-title">{title}</h2> : title}
      <div>
        {order.items.length === 0 && <p className="small muted">Tiệm sẽ cân, đếm và ghi món khi nhận đồ.</p>}
        {order.items.map(i => (
          <div key={i.detailId} className="kh-line">
            <span className="kh-grow">
              {i.serviceName}
              {i.itemCondition && <span className="xs muted">Kiểm đồ: {i.itemCondition}</span>}
            </span>
            <span className="ink2">× {i.quantity} {unit(i.unit)}</span>
            <strong className="kh-amt">{vnd(i.subtotal)}</strong>
          </div>
        ))}
      </div>
      <div className="kh-sum"><span>Phí giao nhận</span><span>{vnd(order.shippingFee)}</span></div>
      {order.discountAmount > 0 && (
        <div className="kh-sum">
          <span>Khuyến mãi {order.promotionName ? `(${order.promotionName})` : ''}</span>
          <span className="kh-money">−{vnd(order.discountAmount)}</span>
        </div>
      )}
      <TotalRow label={paid ? 'Đã thanh toán' : 'Tổng'} amount={order.totalPrice} tentative={order.status === 'PENDING'} />
      {children}
    </div>
  );
}
