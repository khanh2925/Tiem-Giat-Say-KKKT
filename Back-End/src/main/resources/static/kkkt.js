// Dùng chung cho các trang web KKKT: gọi API, "đăng nhập" demo, user tracking, chat widget.
// Chưa có Spring Security nên khách chọn một tài khoản dùng thử (lưu localStorage).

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
  qty(n) { return Number(n).toLocaleString('vi-VN', { maximumFractionDigits: 1 }); },
  date(s) { if (!s) return ''; const d = new Date(s); return isNaN(d) ? '' : d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }); },
  esc(s) { return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); },
  toast(text) {
    let t = document.querySelector('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = text; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2400);
  },
  // Markdown tối thiểu cho câu trả lời của chatbot: **đậm**, *nghiêng*, gạch đầu dòng, xuống dòng.
  // Escape HTML trước rồi mới thêm thẻ, nên chữ của model không chèn được HTML lạ vào trang.
  md(text) {
    const inline = s => KKKT.esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<em>$2</em>');
    const out = []; let list = null;
    for (const raw of String(text ?? '').trim().split('\n')) {
      const line = raw.trim(); const m = line.match(/^([*\-•]|\d+\.)\s+(.*)$/);
      if (m) { if (!list) { list = []; out.push(list); } list.push(inline(m[2])); continue; }
      list = null; if (line) out.push(inline(line));
    }
    return out.map(b => Array.isArray(b) ? '<ul>' + b.map(li => '<li>' + li + '</li>').join('') + '</ul>' : '<p>' + b + '</p>').join('');
  },

  // ---------- trạng thái đơn ----------
  STATUS: {
    PENDING: 'Chờ tiệm nhận đồ', PENDING_PAYMENT: 'Đã nhận đồ, đang kiểm', PROCESSING: 'Đang giặt', READY_FOR_PICKUP: 'Đã xong, chờ trả',
    DELIVERING: 'Đang giao', SHIPPED: 'Đã giao', COMPLETED: 'Hoàn thành', FAILED: 'Giao không thành', CANCELLED: 'Đã huỷ'
  },
  STATUS_TONE: { PENDING: 'warn', PENDING_PAYMENT: 'warn', PROCESSING: 'info', READY_FOR_PICKUP: 'ok', DELIVERING: 'vio', SHIPPED: 'ok', COMPLETED: 'muted', FAILED: 'bad', CANCELLED: 'muted' },
  statusText(s) { return KKKT.STATUS[s] || s || ''; },
  statusBadge(s) { return `<span class="badge badge--${KKKT.STATUS_TONE[s] || 'muted'}">${KKKT.esc(KKKT.statusText(s))}</span>`; },

  // ---------- khách đang "đăng nhập" (demo) ----------
  CUSTOMERS: [[1, 'Nguyễn Văn An'], [2, 'Trần Thị Bình'], [6, 'Lê Minh Chi']],
  customerId() { try { const v = localStorage.getItem('kkkt_customer'); return v ? Number(v) : null; } catch (e) { return null; } },
  customerName() { const id = KKKT.customerId(); const c = KKKT.CUSTOMERS.find(x => x[0] === id); return c ? c[1] : null; },
  initials(name) { const p = String(name).trim().split(/\s+/); return (p.length > 1 ? p[p.length - 2][0] + p[p.length - 1][0] : p[0][0]).toUpperCase(); },
  login(id) { try { if (id) localStorage.setItem('kkkt_customer', id); else localStorage.removeItem('kkkt_customer'); } catch (e) {} location.reload(); },
  sessionId() {
    let s = null; try { s = localStorage.getItem('kkkt_session'); } catch (e) {}
    if (!s) { s = 's-' + Math.random().toString(36).slice(2, 10); try { localStorage.setItem('kkkt_session', s); } catch (e) {} }
    return s;
  },
  // nút tài khoản ở góc phải: chưa đăng nhập thì mở danh sách tài khoản dùng thử
  mountWho() {
    const box = document.getElementById('who'); if (!box) return;
    const name = KKKT.customerName();
    box.innerHTML = `<details class="acct">
      <summary class="acct-btn">${name ? `<span class="avatar" aria-hidden="true">${KKKT.esc(KKKT.initials(name))}</span><span class="acct-name">${KKKT.esc(name)}</span>` : 'Đăng nhập'}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg></summary>
      <div class="acct-menu card">
        <p class="small muted" style="padding: 4px 10px 6px">Tài khoản dùng thử</p>
        ${KKKT.CUSTOMERS.map(c => `<button type="button" class="acct-item ${c[0] === KKKT.customerId() ? 'on' : ''}" data-login="${c[0]}"><span class="avatar" aria-hidden="true">${KKKT.esc(KKKT.initials(c[1]))}</span>${KKKT.esc(c[1])}</button>`).join('')}
        ${name ? '<button type="button" class="acct-item" data-login="">Đăng xuất</button>' : ''}
      </div></details>`;
    box.querySelectorAll('[data-login]').forEach(b => b.onclick = () => KKKT.login(b.dataset.login));
    document.addEventListener('click', e => { const d = box.querySelector('details'); if (d && d.open && !d.contains(e.target)) d.open = false; });
  },

  // ---------- user tracking (phần Thanh) ----------
  // Front-End chỉ gửi VIEW_SERVICE. ADD_TO_CART và ORDER thì server tự ghi khi gọi API giỏ / đặt hàng.
  track(eventType, serviceId) {
    fetch('/api/events', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventType, serviceId, customerId: KKKT.customerId(), sessionId: KKKT.sessionId() }) }).catch(() => {});
  },

  // ---------- chat widget (phần Kha + Khôi) ----------
  QUICK: ['Có khuyến mãi gì không?', 'Giao hụt 2 lần thì sao?', 'Giặt áo vest giá bao nhiêu?', 'Đơn của tôi tới đâu rồi?'],
  mountChat() {
    if (document.querySelector('.chat-fab')) return;
    const fab = document.createElement('button'); fab.className = 'chat-fab'; fab.type = 'button'; fab.setAttribute('aria-expanded', 'false');
    fab.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>Hỏi tiệm';
    const panel = document.createElement('section'); panel.className = 'chat-panel card'; panel.setAttribute('aria-label', 'Trợ lý KKKT');
    panel.innerHTML = `
      <header class="chat-head">
        <span class="avatar avatar--brand" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg></span>
        <span style="flex: 1; min-width: 0"><h3>Trợ lý KKKT</h3><span class="small muted">Giá, giao nhận, khuyến mãi, đơn của bạn</span></span>
        <button type="button" class="icon-btn" data-act="new" aria-label="Cuộc trò chuyện mới" title="Cuộc trò chuyện mới"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"></path><path d="M3 3v5h5"></path></svg></button>
        <button type="button" class="icon-btn" data-act="close" aria-label="Đóng" title="Đóng"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg></button>
      </header>
      <div class="chat-log" aria-live="polite"></div>
      <div class="chat-quick">${KKKT.QUICK.map(q => `<button type="button">${KKKT.esc(q)}</button>`).join('')}</div>
      <form class="chat-form"><label class="sr" for="chatIn">Câu hỏi</label><input id="chatIn" class="in in--sm" placeholder="Nhập câu hỏi…" autocomplete="off" maxlength="500"><button type="submit" class="btn btn--primary btn--sm" aria-label="Gửi"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z"></path><path d="M22 2 11 13"></path></svg></button></form>`;
    document.body.append(panel, fab);

    let session = null, busy = false;
    const log = panel.querySelector('.chat-log'), input = panel.querySelector('input'), quick = panel.querySelector('.chat-quick');
    const add = (html, me) => { const d = document.createElement('div'); d.className = 'chat-msg' + (me ? ' me' : ''); d.innerHTML = html; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; };
    const greet = () => { log.innerHTML = ''; add('<p>Chào bạn, mình là trợ lý của tiệm. Bạn cần hỏi giá dịch vụ, phí giao nhận, khuyến mãi hay tình trạng đơn?</p>'); quick.hidden = false; };
    const ask = async text => {
      if (busy) return; busy = true; quick.hidden = true;
      add('<p>' + KKKT.esc(text) + '</p>', true);
      const wait = add('<span class="typing" aria-label="Đang trả lời"><span></span><span></span><span></span></span>');
      try {
        const data = await KKKT.send('POST', '/api/chat', { message: text, sessionId: session, customerId: KKKT.customerId() });
        session = data.sessionId; wait.innerHTML = KKKT.md(data.answer || 'Mình chưa trả lời được, bạn hỏi lại giúp mình nhé.');
      } catch (e) { wait.innerHTML = '<p>Không kết nối được tới tiệm, bạn thử lại sau nhé.</p>'; wait.classList.add('err-msg'); console.error(e); }
      busy = false; log.scrollTop = log.scrollHeight;
    };
    const open = v => { panel.classList.toggle('open', v); fab.setAttribute('aria-expanded', String(v)); if (v) input.focus(); };
    greet();
    fab.onclick = () => open(!panel.classList.contains('open'));
    panel.querySelector('[data-act=close]').onclick = () => { open(false); fab.focus(); };
    panel.querySelector('[data-act=new]').onclick = () => { session = null; greet(); input.focus(); };
    panel.addEventListener('keydown', e => { if (e.key === 'Escape') { open(false); fab.focus(); } });
    quick.querySelectorAll('button').forEach(b => b.onclick = () => ask(b.textContent));
    panel.querySelector('form').onsubmit = e => { e.preventDefault(); const t = input.value.trim(); if (!t) return; input.value = ''; ask(t); };
    KKKT.openChat = () => open(true);
  }
};
