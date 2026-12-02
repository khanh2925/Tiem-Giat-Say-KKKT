// Tiện ích dùng chung cho cổng thanh toán trực tuyến (PayOS, VNPay)

// T19: Chỉ đọc cờ trạng thái từ URL để kích hoạt tải lại đơn thật từ server, KHÔNG lấy câu thông báo từ URL (chống giả mạo)
export function parseGatewayReturn(searchParams) {
  const gateway = searchParams.get('payos') ? 'PayOS' : searchParams.get('vnpay') ? 'VNPay' : null;
  const status = searchParams.get('payos') || searchParams.get('vnpay');
  if (!status) return null;
  return {
    gateway,
    success: status === 'success',
    orderId: Number(searchParams.get('orderId')) || null
  };
}

export function isPayOSMethod(m) {
  return m?.id === 2 || m?.name?.toLowerCase() === 'payos';
}

export function isVNPayMethod(m) {
  return m?.id === 3 || m?.name?.toLowerCase() === 'vnpay';
}
