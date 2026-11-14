import { useState } from 'react';
import Icon from './Icon';
import StatusChip from './StatusChip';
import { vnd, orderCode } from '../../utils/format';

// Các mảnh giao diện dùng chung cho MỌI màn, đảm bảo tính nhất quán của Hệ thống thiết kế (Design System).

// Đầu trang: tiêu đề + dòng mô tả + nút bên phải (tuân thủ Phân cấp thị giác Visual Hierarchy)
export function PageHeader({ title, sub, children }) {
  return (
    <div className="page-head">
      {/* sub chỉ để hiện số liệu ngắn (ngày, số đơn, nhãn trạng thái) cùng hàng với tiêu đề, không viết câu giới thiệu */}
      <div className="page-title">
        <h1>{title}</h1>
        {sub && <span className="page-meta">{sub}</span>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  );
}

// Tab lọc có số đếm và chuẩn WCAG: items = [{ key, label, count }]
export function Tabs({ items, value, onChange }) {
  return (
    <div className="tabs" role="tablist">
      {items.map(t => (
        <button key={t.key} type="button" role="tab" aria-selected={value === t.key}
          className={'tab' + (value === t.key ? ' on' : '')} onClick={() => onChange(t.key)}>
          <span>{t.label}</span>
          {t.count !== undefined && <span className="tab-count">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

// Ô tìm kiếm có kính lúp (chuẩn công thái học touch target 44px)
export function SearchBox({ value, onChange, placeholder = 'Tìm…', style, autoFocus, type = 'search', inputMode }) {
  return (
    <label className="search" style={style}>
      <Icon name="search" size={17} />
      <span className="sr">{placeholder}</span>
      <input
        type={type}
        inputMode={inputMode}
        autoFocus={autoFocus}
        value={value}
        placeholder={placeholder}
        onChange={e => onChange(e.target.value)}
      />
      {value && (
        <button type="button" className="btn btn-quiet btn-sm" style={{ padding: 0, width: 28, height: 28, minHeight: 28 }}
          aria-label="Xóa từ khóa" onClick={() => onChange('')}>
          <Icon name="x" size={14} />
        </button>
      )}
    </label>
  );
}

// Bộ chip chọn nhanh (Quick-select chips) - Giảm gõ phím thủ công khi thao tác tại quầy
export function QuickSelectChips({ options = [], selected, onSelect, label }) {
  return (
    <div className="col">
      {label && <span className="lbl">{label}</span>}
      <div className="chip-quick-group">
        {options.map(opt => {
          const val = typeof opt === 'object' ? opt.value : opt;
          const text = typeof opt === 'object' ? opt.label : opt;
          const isSelected = selected === val;
          return (
            <button
              key={val}
              type="button"
              className={'chip-quick' + (isSelected ? ' on' : '')}
              onClick={() => onSelect(val)}
            >
              {text}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Thẻ thông số thống kê / KPI (Scale & Proportion - Số lớn 30px đậm nét)
export function StatCard({ label, figure, sub, icon, variant = 'default' }) {
  return (
    <div className={'stat-card ' + variant}>
      <div className="stat-label">
        {icon && <Icon name={icon} size={15} />}
        <span>{label}</span>
      </div>
      <div className="stat-fig">{figure}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

// Hộp thoại (thêm / sửa / xác nhận)
export function Modal({ title, onClose, children, footer, className = '' }) {
  return (
    <div className="modal-back" onClick={onClose}>
      <div className={'modal ' + className} role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
        <div className="row">
          <h2>{title}</h2>
          <span className="spacer" />
          <button type="button" className="btn btn-quiet btn-sm" aria-label="Đóng" onClick={onClose}><Icon name="x" size={18} /></button>
        </div>
        {children}
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

// Ô − số + : value là số lượng; onChange(giá trị mới). typing = cho gõ thẳng số (màn tạo đơn)
export function Stepper({ value, unit: u, step = 1, min = step, onChange, typing, label = 'Số lượng' }) {
  const set = (v) => onChange(Math.max(0, Math.round(v * 10) / 10));
  return (
    <span className="stepper">
      <button type="button" aria-label="Giảm" disabled={value - step < min} onClick={() => set(value - step)}>−</button>
      {typing
        ? <input type="number" inputMode="decimal" step={step} min="0" value={value} aria-label={label} onChange={e => set(Number(e.target.value) || 0)} />
        : <span>{value}{u ? ' ' + u : ''}</span>}
      {typing && u && <small>{u}</small>}
      <button type="button" aria-label="Tăng" onClick={() => set(value + step)}>+</button>
    </span>
  );
}

// Dòng tổng tiền. tag: nhãn vàng cạnh chữ (tentative = "Giá tạm tính" + chú thích tiệm cân lại)
export function TotalRow({ label = 'Tổng', amount, tentative, tag = tentative && 'Giá tạm tính' }) {
  return (
    <>
      <div className="total-row">
        <span className="b">{label}</span>
        {tag && <span className="chip st-pending">{tag}</span>}
        <span className="spacer" />
        <strong className="total-big">{vnd(amount)}</strong>
      </div>
      {tentative && <p className="xs muted">* Tiệm sẽ cân đồ thực tế khi nhận và chụp ảnh xác nhận trước khi giặt.</p>}
    </>
  );
}

// Đầu màn "đã xong" (đặt lịch, tạo đơn): dấu tích, tiêu đề, mã đơn + trạng thái
export function DoneHead({ title, order }) {
  return (
    <div className="done-head">
      <span className="done-icon"><Icon name="check" size={28} /></span>
      <div>
        <h2>{title}</h2>
        <div className="row"><span className="mono done-code">{orderCode(order.id)}</span><StatusChip status={order.status} /></div>
      </div>
    </div>
  );
}

// Các bước tiếp theo của đơn: steps = [{ icon, title, sub, side }] (side: giờ hẹn hoặc nút bên phải)
export function NextSteps({ steps }) {
  return (
    <ol className="next-steps">
      {steps.map(s => (
        <li key={s.title}>
          <span className="next-icon"><Icon name={s.icon} size={18} /></span>
          <div><strong>{s.title}</strong><span className="small ink2">{s.sub}</span></div>
          {s.side && <span className="next-side">{s.side}</span>}
        </li>
      ))}
    </ol>
  );
}

// Trạng thái đang tải / rỗng / lỗi — dùng chung một kiểu chuẩn
export function Loading() {
  return (
    <div className="empty row" style={{ justifyContent: 'center', gap: 10 }}>
      <Icon name="washer" size={20} />
      <span>Đang tải dữ liệu…</span>
    </div>
  );
}

export function Empty({ text = 'Chưa có dữ liệu.', children }) {
  return (
    <div className="empty">
      <p>{text}</p>
      {children && <div style={{ marginTop: 14 }}>{children}</div>}
    </div>
  );
}

export function ErrorBox({ text }) {
  if (!text) return null;
  return (
    <div className="row" style={{ gap: 8, color: 'var(--signal)', padding: '10px 14px', background: 'var(--signal-soft)', borderRadius: 8, border: '1px solid #FECACA' }} role="alert">
      <Icon name="alert" size={16} />
      <span style={{ fontSize: 13.5, fontWeight: 500 }}>{text}</span>
    </div>
  );
}

// Thông báo nhỏ (Toast)
export function useToast() {
  const [msg, setMsg] = useState(null);
  const show = (text, bad = false) => {
    setMsg({ text, bad });
    setTimeout(() => setMsg(null), 2500);
  };
  const el = msg ? (
    <div className={'toast' + (msg.bad ? ' bad' : '')} role="status">
      <Icon name={msg.bad ? 'alert' : 'check'} size={16} />
      <span>{msg.text}</span>
    </div>
  ) : null;
  return [el, show];
}
