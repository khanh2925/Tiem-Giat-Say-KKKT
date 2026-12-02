// Nhãn tiếng Việt, màu và biểu tượng chuẩn cho các enum của backend (đạt chuẩn WCAG AA: luôn có cả Text + Icon)

export const ORDER_STATUS = {
  PENDING: { label: 'Chờ tiếp nhận', cls: 'st-pending', icon: 'clock' },
  PENDING_PAYMENT: { label: 'Đã nhận – chờ kiểm', cls: 'st-pending', icon: 'camera' },   // đã nhận đồ, cân/kiểm, chốt giá (tên enum cũ dễ hiểu nhầm)
  PROCESSING: { label: 'Đang giặt sấy', cls: 'st-process', icon: 'washer' },
  READY_FOR_PICKUP: { label: 'Đã xong – chờ nhận', cls: 'st-ready', icon: 'package' },
  DELIVERING: { label: 'Đang giao hàng', cls: 'st-ship', icon: 'truck' },
  SHIPPED: { label: 'Đã giao', cls: 'st-ship', icon: 'truck' },
  COMPLETED: { label: 'Hoàn tất', cls: 'st-done', icon: 'check-circle' },
  FAILED: { label: 'Giao thất bại', cls: 'st-fail', icon: 'alert' },
  CANCELLED: { label: 'Đã hủy', cls: 'st-fail', icon: 'x' }
};
export const ORDER_STATUS_KEYS = Object.keys(ORDER_STATUS);

export const DELIVERY_STATUS = {
  ASSIGNED: { label: 'Đã phân công', cls: 'st-pending', icon: 'clock' },
  DELIVERING: { label: 'Đang đi', cls: 'st-ship', icon: 'truck' },
  DELIVERED: { label: 'Xong', cls: 'st-done', icon: 'check-circle' },
  FAILED: { label: 'Thất bại', cls: 'st-fail', icon: 'alert' }
};

export const ASSIGNMENT_TYPE = {
  PICKUP: 'Lấy đồ từ khách',
  RETURN: 'Giao đồ sạch cho khách'
};

export const WORK_SHIFT = {
  MORNING: 'Ca sáng',
  AFTERNOON: 'Ca chiều',
  EVENING: 'Ca tối',
  FULL_TIME: 'Toàn thời gian'
};

export const WORK_STATUS = {
  ACTIVE: 'Đang làm',
  PROBATION: 'Thử việc',
  INACTIVE: 'Đã nghỉ'
};

export const SUPPORT_STATUS = {
  PENDING: { label: 'Mới', customerLabel: 'Đã gửi', cls: 'st-pending', icon: 'clock' },
  PROCESSING: { label: 'Đang xử lý', customerLabel: 'Đang xử lý', cls: 'st-process', icon: 'washer' },
  RESOLVED: { label: 'Đã xử lý', customerLabel: 'Đã xử lý', cls: 'st-done', icon: 'check-circle' },
  CLOSED: { label: 'Đã đóng', customerLabel: 'Đã đóng', cls: 'chip-gray', icon: 'check' }
};

export const PAYMENT_STATUS = {
  PENDING: { label: 'Chưa thanh toán', cls: 'st-pending', icon: 'clock' },
  SUCCESS: { label: 'Đã thanh toán', cls: 'st-done', icon: 'check-circle' },
  FAILED: { label: 'Thanh toán lỗi', cls: 'st-fail', icon: 'alert' },
  REFUNDED: { label: 'Đã hoàn tiền', cls: 'chip-gray', icon: 'back' }
};

export const ROLE_LABEL = { ADMIN: 'Quản lý', STAFF: 'Nhân viên', SHIPPER: 'Shipper', CUSTOMER: 'Khách hàng' };

export const PROMO_STATE = {
  run: ['Đang chạy', 'success'],
  soon: ['Sắp chạy', 'processing'],
  off: ['Tạm ngưng', 'default'],
  exp: ['Hết hạn', 'error']
};

export function promoStateOf(p) {
  const today = new Date().toLocaleDateString('sv-SE');
  if (p.endDate && p.endDate < today) return 'exp';
  if (!p.active) return 'off';
  if (p.startDate && p.startDate > today) return 'soon';
  return 'run';
}
