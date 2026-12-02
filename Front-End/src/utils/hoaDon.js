import { vnd, orderCode, dateTime, qtyText } from './format';

// Chữ của khách/đơn đưa vào HTML hóa đơn phải thoát ký tự đặc biệt
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// In hóa đơn khổ giấy nhiệt 80mm qua một iframe ẩn (không dính menu, nút của trang)
export function inHoaDon(order, payment) {
  const row = (left, right, bold) => `<tr${bold ? ' class="b"' : ''}><td>${left}</td><td class="r">${right}</td></tr>`;
  const items = order.items.map((i) => row(`${esc(i.serviceName)}<br><small>${esc(qtyText(i.quantity, i.unit))} × ${vnd(i.unitPrice)}</small>`, vnd(i.subtotal))).join('');
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Hóa đơn ${orderCode(order.id)}</title><style>
    @page { size: 80mm auto; margin: 4mm; }
    body { font: 12px/1.45 Arial, sans-serif; color: #000; margin: 0; }
    h1 { font-size: 16px; margin: 0; text-align: center; } h2 { font-size: 13px; margin: 6px 0; text-align: center; }
    p { margin: 2px 0; } .c { text-align: center; } table { width: 100%; border-collapse: collapse; font-size: inherit; }
    td { padding: 3px 0; vertical-align: top; } .r { text-align: right; white-space: nowrap; } .b td { font-weight: bold; font-size: 14px; }
    hr { border: 0; border-top: 1px dashed #000; margin: 6px 0; } small { color: #333; }
  </style></head><body>
    <h1>KKKT – Tiệm giặt sấy</h1>
    <h2>HÓA ĐƠN THANH TOÁN</h2>
    <p>Mã đơn: <b>${orderCode(order.id)}</b></p>
    <p>Khách: ${esc(order.customerName)} · ${esc(order.customerPhone)}</p>
    <p>Ngày nhận đồ: ${esc(dateTime(order.receivedDate))}</p>
    ${order.receivingStaffName ? `<p>NV tiếp nhận: ${esc(order.receivingStaffName)}</p>` : ''}
    <hr><table>${items}</table><hr>
    <table>
      ${order.shippingFee > 0 ? row('Phí giao nhận', vnd(order.shippingFee)) : ''}
      ${order.discountAmount > 0 ? row(`Khuyến mãi ${esc(order.promotionName || '')}`, '−' + vnd(order.discountAmount)) : ''}
      ${row('Tổng tiền', vnd(order.totalPrice), true)}
      ${row('Đã thu', vnd(payment.amount))}
      ${row('Hình thức', esc(payment.paymentMethodName))}
      ${payment.transactionId ? row('Mã giao dịch', esc(payment.transactionId)) : ''}
      ${row('Thời gian thu', esc(dateTime(payment.paymentDate)))}
    </table>
    <hr><p class="c">Cảm ơn quý khách, hẹn gặp lại!</p>
  </body></html>`;

  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0;';
  document.body.appendChild(frame);
  frame.contentDocument.open();
  frame.contentDocument.write(html);
  frame.contentDocument.close();
  frame.contentWindow.focus();
  frame.contentWindow.print();
  setTimeout(() => frame.remove(), 1000);
}
