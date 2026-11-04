// Dùng chung cho các trang web KKKT: gọi API, "đăng nhập" demo, user tracking, chat widget.
// Chưa có Spring Security nên khách được chọn bằng ô chọn ở góc trên (lưu localStorage).

const KKKT = {
  // ---------- gọi API ----------
  async get(url) { const r = await fetch(url); if (!r.ok) throw new Error(await r.text() || ('Lỗi ' + r.status)); return r.json(); },
  async send(method, url, body) {
    const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body == null ? undefined : JSON.stringify(body) });
    if (r.status === 204) return null;
    const text = await r.text();
    if (!r.ok) throw new Error(text || ('Lỗi ' + r.status));
    try { return JSON.parse(text); } catch (e) { return text; }
  },
  vnd(n) { return Math.round(n || 0).toLocaleString('vi-VN') + ' đ'; },
  unit(u) { return !u ? 'lần' : (u.toUpperCase() === 'KG' ? 'kg' : (u.toUpperCase() === 'ITEM' ? 'món' : u.toLowerCase())); },
  esc(s) { return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); },
  toast(text) {
    let t = document.querySelector('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = text; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2200);
  },

  // ---------- trạng thái đơn ----------
  STATUS: {
    PENDING: 'Chờ tiệm nhận đồ', PENDING_PAYMENT: 'Đã nhận đồ, đang kiểm', PROCESSING: 'Đang giặt', READY_FOR_PICKUP: 'Đã xong, chờ trả',
    DELIVERING: 'Đang giao', SHIPPED: 'Đã giao', COMPLETED: 'Hoàn thành', FAILED: 'Giao không thành', CANCELLED: 'Đã huỷ'
  },
  statusText(s) { return KKKT.STATUS[s] || s || ''; },

  // ---------- khách đang "đăng nhập" (demo) ----------
  CUSTOMERS: [[1, 'Nguyễn Văn An'], [2, 'Trần Thị Bình'], [6, 'Lê Minh Chi']],
  customerId() { const v = localStorage.getItem('kkkt_customer'); return v ? Number(v) : null; },
  customerName() { const id = KKKT.customerId(); const c = KKKT.CUSTOMERS.find(x => x[0] === id); return c ? c[1] : null; },
  sessionId() {
    let s = localStorage.getItem('kkkt_session');
    if (!s) { s = 's-' + Math.random().toString(36).slice(2, 10); localStorage.setItem('kkkt_session', s); }
    return s;
  },
  // ô chọn khách, gắn vào phần tử có id="who"
  mountWho() {
    const box = document.getElementById('who'); if (!box) return;
    const cur = KKKT.customerId();
    box.innerHTML = '<label class="small muted" for="whoSel">Khách</label> <select id="whoSel" class="in in--sm" style="width: auto; display: inline-block"><option value="">Chưa đăng nhập</option>'
      + KKKT.CUSTOMERS.map(c => `<option value="${c[0]}" ${c[0] === cur ? 'selected' : ''}>${c[1]}</option>`).join('') + '</select>';
    document.getElementById('whoSel').onchange = e => { if (e.target.value) localStorage.setItem('kkkt_customer', e.target.value); else localStorage.removeItem('kkkt_customer'); location.reload(); };
  },

  // ---------- user tracking (phần Thanh) ----------
  // Front-End chỉ gửi VIEW_SERVICE. ADD_TO_CART và ORDER thì server tự ghi khi gọi API giỏ / đặt hàng.
  track(eventType, serviceId) {
    fetch('/api/events', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventType, serviceId, customerId: KKKT.customerId(), sessionId: KKKT.sessionId() }) }).catch(() => {});
  },

  // ---------- chat widget (phần Kha + Khánh) ----------
  mountChat() {
    if (document.querySelector('.chat-fab')) return;
    const fab = document.createElement('button'); fab.className = 'chat-fab'; fab.type = 'button'; fab.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>Hỏi tiệm';
    const panel = document.createElement('div'); panel.className = 'chat-panel card';
    panel.innerHTML = `
      <div class="chat-head"><h3>Trợ lý KKKT</h3><button type="button" class="btn btn--quiet btn--sm" data-act="new">Chat mới</button></div>
      <div class="chat-log"><div class="chat-msg">Mình là trợ lý của tiệm. Hỏi mình về dịch vụ, giá, phí giao nhận, khuyến mãi hay đơn của bạn.</div></div>
      <div class="chat-quick">
        <button type="button">Giao hụt 2 lần thì sao?</button>
        <button type="button">Có khuyến mãi gì không?</button>
        <button type="button">Áo vest dính mực giặt bao nhiêu?</button>
        <button type="button">Đơn của tôi tới đâu rồi?</button>
      </div>
      <form class="chat-form"><input class="in in--sm" placeholder="Nhập câu hỏi" autocomplete="off"><button type="submit" class="btn btn--primary btn--sm">Gửi</button></form>`;
    document.body.append(fab, panel);
    let session = null;
    const log = panel.querySelector('.chat-log'), input = panel.querySelector('input');
    const add = (text, me) => { const d = document.createElement('div'); d.className = 'chat-msg' + (me ? ' me' : ''); d.textContent = text; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; };
    const ask = async text => {
      add(text, true); const wait = add('Đang trả lời…');
      try {
        const data = await KKKT.send('POST', '/api/chat', { message: text, sessionId: session, customerId: KKKT.customerId() });
        session = data.sessionId; wait.textContent = data.answer || 'Mình chưa trả lời được, bạn hỏi lại giúp mình nhé.';
      } catch (e) { wait.textContent = 'Không kết nối được tới tiệm, bạn thử lại sau nhé.'; console.error(e); }
    };
    fab.onclick = () => { panel.classList.toggle('open'); if (panel.classList.contains('open')) input.focus(); };
    panel.querySelector('[data-act=new]').onclick = () => { session = null; log.innerHTML = ''; add('Bắt đầu cuộc trò chuyện mới.'); };
    panel.querySelectorAll('.chat-quick button').forEach(b => b.onclick = () => ask(b.textContent));
    panel.querySelector('form').onsubmit = e => { e.preventDefault(); const t = input.value.trim(); if (!t) return; input.value = ''; ask(t); };
  }
};
