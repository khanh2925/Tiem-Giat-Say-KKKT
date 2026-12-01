// Tiện ích dùng chung cho cổng thanh toán trực tuyến (VNPay, PayOS)

export function parseGatewayReturn(searchParams) {
  const gateway = searchParams.get('payos') ? 'PayOS' : searchParams.get('vnpay') ? 'VNPay' : null;
  const status = searchParams.get('payos') || searchParams.get('vnpay');
  if (!status) return null;
  const success = status === 'success';
  const text = searchParams.get('message') || (success ? `Thanh toán ${gateway} thành công` : `Thanh toán ${gateway} thất bại`);
  const orderId = Number(searchParams.get('orderId')) || null;
  return { gateway, success, text, orderId };
}

export function withOnlineGateways(methods = []) {
  const list = [...methods];
  for (const gw of [{ id: 'VNPAY', name: 'VNPay' }, { id: 'PAYOS', name: 'PayOS' }]) {
    if (!list.some(m => m.name?.toLowerCase() === gw.name.toLowerCase())) list.push(gw);
  }
  return list;
}
