// Nhãn tiếng Việt và màu cho các enum của backend

export const ORDER_STATUS = {
  PENDING: { label: 'Chờ tiếp nhận', cls: 'st-pending' },
  PENDING_PAYMENT: { label: 'Chờ thanh toán', cls: 'st-pending' },
  PROCESSING: { label: 'Đang giặt sấy', cls: 'st-process' },
  READY_FOR_PICKUP: { label: 'Đã xong – chờ nhận', cls: 'st-ready' },
  DELIVERING: { label: 'Đang giao hàng', cls: 'st-ship' },
  SHIPPED: { label: 'Đã giao', cls: 'st-ship' },
  COMPLETED: { label: 'Hoàn tất', cls: 'st-done' },
  FAILED: { label: 'Giao thất bại', cls: 'st-fail' },
  CANCELLED: { label: 'Đã hủy', cls: 'st-fail' }
};
export const ORDER_STATUS_KEYS = Object.keys(ORDER_STATUS);

export const DELIVERY_STATUS = {
  ASSIGNED: { label: 'Đã phân công', cls: 'st-pending' },
  DELIVERING: { label: 'Đang đi', cls: 'st-ship' },
  DELIVERED: { label: 'Xong', cls: 'st-done' },
  FAILED: { label: 'Thất bại', cls: 'st-fail' }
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
  PENDING: { label: 'Mới', customerLabel: 'Đã gửi', cls: 'st-pending' },
  PROCESSING: { label: 'Đang xử lý', customerLabel: 'Đang xử lý', cls: 'st-process' },
  RESOLVED: { label: 'Đã xử lý', customerLabel: 'Đã xử lý', cls: 'st-done' },
  CLOSED: { label: 'Đã đóng', customerLabel: 'Đã đóng', cls: 'chip-gray' }
};

export const PAYMENT_STATUS = {
  PENDING: { label: 'Chưa thanh toán', cls: 'st-pending' },
  SUCCESS: { label: 'Đã thanh toán', cls: 'st-done' },
  FAILED: { label: 'Thanh toán lỗi', cls: 'st-fail' },
  REFUNDED: { label: 'Đã hoàn tiền', cls: 'chip-gray' }
};

export const ROLE_LABEL = { ADMIN: 'Quản lý', STAFF: 'Nhân viên', SHIPPER: 'Shipper', CUSTOMER: 'Khách hàng' };
