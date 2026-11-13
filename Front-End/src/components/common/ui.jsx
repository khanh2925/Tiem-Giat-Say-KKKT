import { useState } from 'react';
import Icon from './Icon';

// Các mảnh giao diện dùng chung cho MỌI màn, để màn nào cũng giống nhau.

// Đầu trang: tiêu đề + dòng mô tả + nút bên phải
export function PageHeader({ title, sub, children }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {sub && <p className="muted small">{sub}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  );
}

// Tab lọc có số đếm: items = [{ key, label, count }]
export function Tabs({ items, value, onChange }) {
  return (
    <div className="tabs" role="tablist">
      {items.map(t => (
        <button key={t.key} type="button" role="tab" aria-selected={value === t.key}
          className={'tab' + (value === t.key ? ' on' : '')} onClick={() => onChange(t.key)}>
          {t.label}
          {t.count !== undefined && <span className="tab-count">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

// Ô tìm kiếm có kính lúp
export function SearchBox({ value, onChange, placeholder = 'Tìm…', style, autoFocus }) {
  return (
    <label className="search" style={style}>
      <Icon name="search" size={16} />
      <span className="sr">{placeholder}</span>
      <input type="search" autoFocus={autoFocus} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} />
    </label>
  );
}

// Hộp thoại (thêm / sửa / xác nhận)
export function Modal({ title, onClose, children, footer }) {
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
        <div className="row">
          <h2>{title}</h2>
          <span className="spacer" />
          <button type="button" className="btn btn-quiet btn-sm" aria-label="Đóng" onClick={onClose}><Icon name="x" /></button>
        </div>
        {children}
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

// Trạng thái đang tải / rỗng / lỗi — dùng chung một kiểu
export function Loading() {
  return <div className="empty">Đang tải…</div>;
}
export function Empty({ text = 'Chưa có dữ liệu.', children }) {
  // children: nút hành động đặt dưới dòng chữ (vd "Làm mới")
  return <div className="empty">{text}{children && <div style={{ marginTop: 12 }}>{children}</div>}</div>;
}
export function ErrorBox({ text }) {
  return text ? <p className="err" role="alert">{text}</p> : null;
}

// Thông báo nhỏ góc phải dưới: const [toast, showToast] = useToast(); ... {toast}
export function useToast() {
  const [msg, setMsg] = useState(null);
  const show = (text, bad = false) => {
    setMsg({ text, bad });
    setTimeout(() => setMsg(null), 2500);
  };
  const el = msg ? <div className={'toast' + (msg.bad ? ' bad' : '')} role="status">{msg.text}</div> : null;
  return [el, show];
}
