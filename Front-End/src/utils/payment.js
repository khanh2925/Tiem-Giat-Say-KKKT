// Tiện ích dùng chung cho cổng thanh toán trực tuyến PayOS

export function parseGatewayReturn(searchParams) {
  const status = searchParams.get('payos');
  if (!status) return null;
  const success = status === 'success';
  const text = searchParams.get('message') || (success ? 'Thanh toán PayOS thành công' : 'Thanh toán PayOS thất bại');
  const orderId = Number(searchParams.get('orderId')) || null;
  return { gateway: 'PayOS', success, text, orderId };
}

export function withOnlineGateways(methods = []) {
  const list = [...methods];
  if (!list.some(m => m.name?.toLowerCase() === 'payos')) {
    list.push({ id: 'PAYOS', name: 'PayOS' });
  }
  return list;
}
