// Gọi API backend. Khi chạy dev, Vite chuyển /api sang http://localhost:8080 (xem vite.config.js)

async function request(method, url, body) {
  const opts = { method, headers: {} };
  if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(url, opts);   // cùng địa chỉ với trang nên trình duyệt tự gửi cookie phiên đăng nhập
  // Hết phiên (server khởi động lại, quá 12 giờ không dùng): xóa người dùng đã lưu, về trang đăng nhập đúng khu
  if (res.status === 401 && !url.startsWith('/api/auth/')) {
    try {
      localStorage.removeItem('kkkt_user');
      sessionStorage.setItem('kkkt_expired', '1');
    } catch { /* bỏ qua */ }
    const staffArea = /^\/(admin|employee|shipper)/.test(window.location.pathname);
    window.location.href = staffArea ? '/dang-nhap' : '/khach/dang-nhap';
    throw new Error('Phiên đăng nhập đã hết, vui lòng đăng nhập lại.');
  }
  const text = await res.text();
  let data = text;
  try { data = text ? JSON.parse(text) : null; } catch { /* backend trả chuỗi thường */ }
  if (!res.ok) {
    // backend trả lỗi nghiệp vụ dạng chuỗi tiếng Việt, hoặc JSON {message}
    const msg = typeof data === 'string' && data ? data : (data && (data.message || data.error)) || ('Lỗi ' + res.status);
    throw new Error(msg);
  }
  return data;
}

export const api = {
  get: (url) => request('GET', url),
  post: (url, body) => request('POST', url, body ?? {}),
  put: (url, body) => request('PUT', url, body ?? {}),
  patch: (url, body) => request('PATCH', url, body ?? {}),
  del: (url) => request('DELETE', url)
};

// Ghi sự kiện cho phần gợi ý (VIEW_SERVICE...). Lỗi thì bỏ qua, không làm phiền người dùng
export function trackEvent(eventType, serviceId, customerId) {
  fetch('/api/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ eventType, serviceId, customerId, sessionId: sessionId() })
  }).catch(() => {});
}

function sessionId() {
  try {
    let s = sessionStorage.getItem('kkkt_session');
    if (!s) { s = Math.random().toString(36).slice(2); sessionStorage.setItem('kkkt_session', s); }
    return s;
  } catch { return null; }
}
