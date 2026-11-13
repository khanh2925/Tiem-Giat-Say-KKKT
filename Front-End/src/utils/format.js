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
