// Định dạng tiền, ngày giờ, mã đơn

export function vnd(n) {
  if (n === null || n === undefined || isNaN(n)) return '0 đ';
  return Math.round(Number(n)).toLocaleString('vi-VN') + ' đ';
}

export function orderCode(id) {
  if (id === null || id === undefined) return '';
  return 'DH-' + String(id).padStart(4, '0');
}

// "2026-11-12T09:30:00" -> "12/11/2026 09:30"
export function dateTime(s) {
  if (!s) return '';
  const d = new Date(s);
  if (isNaN(d)) return String(s);
  const p = (x) => String(x).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function receivedInRange(receivedDate, from, to) {
  if (!from || !to) return true;
  // receivedDate là LocalDateTime từ API, giữ ngày lịch thay vì đổi múi giờ.
  const day = receivedDate?.slice(0, 10);
  return !!day && day >= from && day <= to;
}

// "2026-11-12" -> "12/11/2026"
export function date(s) {
  if (!s) return '';
  const d = new Date(s);
  if (isNaN(d)) return String(s);
  const p = (x) => String(x).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function initials(name) {
  if (!name) return '?';
  const w = name.trim().split(/\s+/);
  return ((w[0]?.[0] || '') + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase();
}

// Cách gửi đồ + cách nhận lại của đơn (isDelivery null ở đơn cũ: theo isPickup)
export function shipText(o) {
  const back = o.isDelivery ?? o.isPickup;
  if (o.isPickup && back) return 'Lấy & giao tận nhà';
  if (o.isPickup) return 'Lấy tận nhà, nhận tại quầy';
  if (back) return 'Gửi tại quầy, giao tận nhà';
  return 'Gửi & nhận tại quầy';
}

// Giờ hẹn: ("2026-11-15", "Sáng (08:00–11:00)") -> "Sáng (08:00–11:00) 15/11"
export function slotText(day, sessionName) {
  if (!day) return '';
  const [, m, d] = day.split('-');
  return `${sessionName || ''} ${Number(d)}/${Number(m)}`.trim();
}

// Đơn vị tính của dịch vụ: "KG" -> "kg", "ITEM" -> "món"; bước tăng giảm số lượng (kg tăng 0,5)
const UNIT = { KG: 'kg', ITEM: 'món' };
export const unit = (u) => UNIT[u] || u;
export const stepOf = (u) => (u === 'KG' ? 0.5 : 1);

// Mã yêu cầu hỗ trợ, dùng chung cho màn khách và màn nhân viên: 3 -> "YC-003"
export const reqCode = (id) => 'YC-' + String(id).padStart(3, '0');

export const QTY = { KG: { min: 0.1, max: 100 }, ITEM: { min: 1, max: 100 } };
// Định dạng số lượng kèm đơn vị, làm tròn 1 chữ số lẻ và dùng dấu phẩy ("3,4 kg", "3 món")
export function qtyText(q, u) {
  const n = Math.round((Number(q) || 0) * 10) / 10;
  const num = Number.isInteger(n) ? String(n) : String(n).replace('.', ',');
  return u ? `${num} ${unit(u)}` : num;
}
// Đưa số gõ tay về đúng luật: kg 1 chữ số lẻ, món số nguyên, kẹp trong [min, max]
export function chuanSoLuong(u, v) {
  const { min, max } = QTY[u === 'KG' ? 'KG' : 'ITEM'];
  const n = Number(String(v ?? '').replace(',', '.'));
  if (!Number.isFinite(n)) return min;
  const r = u === 'KG' ? Math.round(n * 10) / 10 : Math.round(n);
  return Math.min(max, Math.max(min, r));
}

// Gom content, response và customerReply thành danh sách tin nhắn sắp theo thời gian
export function parseSupportChat(r) {
  if (!r) return [];
  const baseDate = r.createdAt ? new Date(r.createdAt) : new Date();
  const baseYear = isNaN(baseDate) ? new Date().getFullYear() : baseDate.getFullYear();
  const secTs = (d) => (d && !isNaN(d) ? Math.floor(d.getTime() / 1000) * 1000 : 0);

  const msgs = [];
  if (r.content) {
    msgs.push({ key: 'init', from: 'CUSTOMER', text: r.content, time: dateTime(r.createdAt), ts: secTs(baseDate), order: 0 });
  }

  const pushLines = (raw, from, fallbackDate, baseOrder) => {
    if (!raw) return;
    raw.split('\n').forEach((line, idx) => {
      const m = line.match(/^\[(\d{2}):(\d{2})(?::(\d{2}))?\s+(\d{2})\/(\d{2})\]\s*(.*)$/);
      if (m) {
        const [, hh, mm, ss = '00', dd, mo, text] = m;
        const d = new Date(baseYear, Number(mo) - 1, Number(dd), Number(hh), Number(mm), Number(ss), 0);
        msgs.push({ key: `${from}-${idx}`, from, text, time: `${dd}/${mo}/${baseYear} ${hh}:${mm}`, ts: d.getTime(), order: baseOrder + idx });
      } else if (line.trim()) {
        const d = fallbackDate ? new Date(fallbackDate) : baseDate;
        msgs.push({ key: `${from}-${idx}`, from, text: line, time: dateTime(fallbackDate), ts: secTs(d), order: baseOrder + idx });
      }
    });
  };

  pushLines(r.customerReply, 'CUSTOMER', r.createdAt, 100);
  pushLines(r.response, 'STAFF', r.resolvedAt || r.createdAt, 200);

  return msgs.sort((a, b) => (a.ts - b.ts) || (a.order - b.order));
}
