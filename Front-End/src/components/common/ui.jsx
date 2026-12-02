import { useState } from 'react';
import { App, Alert, Avatar, Badge, Button, Card, Empty as AntEmpty, Flex, Input, InputNumber, Modal as AntModal, Segmented, Space, Spin, Statistic, Tag, Tooltip, Typography } from 'antd';
import Icon from './Icon';
import StatusChip from './StatusChip';
import { vnd, orderCode, initials, QTY, chuanSoLuong, qtyText } from '../../utils/format';

// Các mảnh giao diện dùng chung cho MỌI màn, dựng trên Ant Design để cả app cùng một kiểu.
// Màn nào cũng dùng các mảnh này (hoặc component Ant Design trực tiếp), không tự vẽ nút / bảng / hộp thoại.

// Chiều cao chuẩn để các khung kéo tới đáy màn hình (trang có PageHeader), và chiều cao phần cuộn của bảng trong khung
export const FULL_H = 'calc(100dvh - 138px)';
export const TABLE_Y = 'calc(100dvh - 193px)';        // bảng nằm thẳng trong Card không tiêu đề
export const TABLE_Y_TABS = 'calc(100dvh - 250px)';   // bảng trong Card có tiêu đề (vd hàng Tabs)

// Logo chữ của tiệm: icon máy giặt nét mảnh + "KKKT" (không ô vuông, không dòng chữ phụ)
export function Brand({ size = 'md' }) {
  return <span className={'brand brand-' + size}><Icon name="logo" size={size === 'sm' ? 18 : 22} /><b>KKKT</b></span>;
}

// Avatar chữ viết tắt tên (nền xanh nhạt)
export function NameAvatar({ name, size, style }) {
  return <Avatar size={size} style={{ background: '#EEF4FC', color: '#084C91', fontWeight: 600, flex: 'none', ...style }}>{initials(name)}</Avatar>;
}

// Ô nhập tiền: số có dấu chấm ngăn cách, đuôi "đ" (dùng trong Form.Item như InputNumber)
// Không đặt min: gõ số âm thì quy tắc của Form báo lỗi, không lặng lẽ đổi thành 0
export function MoneyInput(props) {
  return <InputNumber style={{ width: '100%' }} step={1000} suffix="đ" {...props}
    formatter={v => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.')} parser={v => v.replace(/\./g, '')} />;
}

// Đầu trang: tiêu đề + số liệu ngắn cùng hàng (sub) + nút bên phải.
// onRefresh: hàm tải lại dữ liệu (trả Promise) -> thêm nút Làm mới ở cuối, không phải tải lại cả trang
export function PageHeader({ title, sub, children, onRefresh }) {
  return (
    <div className="page-head">
      <div className="page-title">
        <h1>{title}</h1>
        {sub && <span className="page-meta">{sub}</span>}
      </div>
      {(children || onRefresh) && <div className="page-actions">{children}{onRefresh && <RefreshButton onRefresh={onRefresh} />}</div>}
    </div>
  );
}

// Nút Làm mới: icon xoay trong lúc tải, xong báo nhỏ
export function RefreshButton({ onRefresh }) {
  const { message } = App.useApp();
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      const ok = await onRefresh();
      if (ok !== false) message.success('Đã cập nhật dữ liệu mới', 1);
    } catch { /* Lỗi đã được load() hiển thị */ }
    finally { setBusy(false); }
  };
  return (
    <Tooltip title="Làm mới">
      <Button aria-label="Làm mới" loading={busy} icon={<Icon name="refresh" size={16} />} onClick={run} />
    </Tooltip>
  );
}

// Tab lọc có số đếm: items = [{ key, label, count }]
export function Tabs({ items, value, onChange }) {
  return (
    // Bọc div cuộn ngang để màn hẹp (điện thoại) không bị tràn khi nhiều tab
    <div className="tabs-scroll"><Segmented value={value} onChange={onChange} options={items.map(t => ({
      value: t.key,
      label: <Flex align="center" gap={6}>{t.label}{t.count !== undefined && <Badge count={t.count} showZero overflowCount={999} color={value === t.key ? '#0A66C2' : '#E2E7EE'} style={{ color: value === t.key ? '#fff' : '#4B5565' }} />}</Flex>
    }))} /></div>
  );
}

// Ô tìm kiếm có kính lúp và nút xóa nhanh
export function SearchBox({ value, onChange, placeholder = 'Tìm…', style, autoFocus, inputMode }) {
  return (
    <Input allowClear value={value} placeholder={placeholder} style={{ width: 260, ...style }} autoFocus={autoFocus} inputMode={inputMode}
      prefix={<Icon name="search" size={16} />} aria-label={placeholder} onChange={e => onChange(e.target.value)} />
  );
}

// Chọn nhanh một giá trị trong vài lựa chọn (giảm gõ phím ở quầy)
export function QuickSelectChips({ options = [], selected, onSelect, label, className }) {
  return (
    <Flex vertical gap={6}>
      {label && <span className="lbl">{label}</span>}
      <Flex wrap gap={6}>
        {options.map(opt => {
          const val = typeof opt === 'object' ? opt.value : opt;
          return <Tag.CheckableTag key={val} className={className} checked={selected === val} onChange={() => onSelect(val)}>{typeof opt === 'object' ? opt.label : opt}</Tag.CheckableTag>;
        })}
      </Flex>
    </Flex>
  );
}

// Ô số liệu (Báo cáo): nhãn, số lớn, dòng phụ
export function StatCard({ label, figure, sub, icon, variant = 'default' }) {
  return (
    <Card size="small" style={variant === 'primary' ? { background: '#0A66C2', borderColor: '#0A66C2' } : undefined}>
      <Statistic title={<Flex align="center" gap={6} style={variant === 'primary' ? { color: '#DCE9F8' } : undefined}>{icon && <Icon name={icon} size={15} />}{label}</Flex>}
        value={figure} valueStyle={{ fontWeight: 700, fontSize: 28, color: variant === 'primary' ? '#fff' : undefined }} />
      {sub && <Typography.Text type="secondary" style={{ fontSize: 12.5, color: variant === 'primary' ? '#DCE9F8' : undefined }}>{sub}</Typography.Text>}
    </Card>
  );
}

// Hộp thoại (thêm / sửa / xem): footer là các nút cuối hộp (Hủy rồi Lưu)
export function Modal({ title, onClose, children, footer, className = '', width }) {
  return (
    <AntModal open title={title} onCancel={onClose} footer={footer ?? null} className={className} width={width} destroyOnHidden>
      <Flex vertical gap={14}>{children}</Flex>
    </AntModal>
  );
}

// Ô − số + : value là số lượng; onChange(giá trị mới). typing = cho gõ thẳng số (màn tạo đơn)
// typing="blur": gõ xong (rời ô / Enter) mới gọi onChange 1 lần, cho chỗ lưu thẳng lên server như giỏ hàng
// size="large": nút cao 44px+ cho ngón tay (màn hay mở bằng điện thoại); showStep: nút ghi rõ bước, vd "−0,1"
export function Stepper({ value, unit: u, rawUnit, step = 1, min = step, onChange, typing, label = 'Số lượng', size, showStep }) {
  const { message } = App.useApp();
  const effectiveUnit = rawUnit || (u === 'kg' || step < 1 ? 'KG' : 'ITEM');
  const { min: ruleMin, max: ruleMax } = QTY[effectiveUnit === 'KG' ? 'KG' : 'ITEM'];
  const stepText = showStep ? String(step).replace('.', ',') : '';
  const round = (n) => Math.max(0, Math.round(n * 10) / 10);
  const set = (v) => {
    if (v === '' || v === null || v === undefined) return;
    const raw = String(v).trim().replace(',', '.');
    const num = Number(raw);
    const next = chuanSoLuong(effectiveUnit, raw);
    if (!Number.isFinite(num) || num < ruleMin) {
      message.info(effectiveUnit === 'KG' ? 'Tối thiểu 0,1 kg' : 'Tối thiểu 1 món');
    } else if (num > ruleMax) {
      message.info(effectiveUnit === 'KG' ? 'Tối đa 100 kg' : 'Tối đa 100 món');
    }
    onChange(next);
  };
  const [blurs, setBlurs] = useState(0);   // typing="blur": đổi key sau mỗi lần gõ để ô hiện lại đúng số đã lưu (vd gõ rỗng hoặc sai bị bỏ qua)
  return (
    <Flex align="center" gap={8}>
    <Space.Compact>
      <Button size={size} aria-label="Giảm" disabled={value <= min} onClick={() => onChange(Math.max(min, round(value - step)))}>−{stepText}</Button>
      {typing
        ? <InputNumber size={size} step={step} controls={false} aria-label={label} style={{ width: 64 }} className="stepper-num"
            key={typing === 'blur' ? `${value}-${blurs}` : undefined} parser={(val) => (val ? String(val).replace(',', '.') : '')}
            {...(typing === 'blur'
              ? { defaultValue: value, onBlur: e => { set(e.target.value); setBlurs(b => b + 1); }, onPressEnter: e => e.target.blur() }
              : { value, onChange: set })} />
        : <Button size={size} tabIndex={-1} style={{ minWidth: 56, pointerEvents: 'none', fontWeight: 600 }}>{qtyText(value)}</Button>}
      <Button size={size} aria-label="Tăng" disabled={value >= ruleMax} onClick={() => onChange(Math.min(ruleMax, round(value + step)))}>+{stepText}</Button>
    </Space.Compact>
    {u && <Typography.Text type="secondary">{u}</Typography.Text>}
    </Flex>
  );
}

// Dòng tổng tiền. tag: nhãn vàng cạnh chữ (tentative = "Giá tạm tính" + chú thích tiệm cân lại)
export function TotalRow({ label = 'Tổng', amount, tentative, tag = tentative && 'Giá tạm tính' }) {
  return (
    <>
      <div className="total-row">
        <span className="b">{label}</span>
        {tag && <Tag color="gold" bordered={false}>{tag}</Tag>}
        <span className="spacer" />
        <strong className="total-big">{vnd(amount)}</strong>
      </div>
      {tentative && <Typography.Text type="secondary" style={{ fontSize: 12 }}>* Tiệm sẽ cân đồ thực tế khi nhận và chụp ảnh xác nhận trước khi giặt.</Typography.Text>}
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
        <Flex align="center" gap={8}><span className="mono done-code">{orderCode(order.id)}</span><StatusChip status={order.status} /></Flex>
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

// Trạng thái đang tải / rỗng / lỗi
export function Loading() {
  return <Flex justify="center" style={{ padding: 36 }}><Spin tip="Đang tải dữ liệu…"><div style={{ width: 120, height: 40 }} /></Spin></Flex>;
}

export function Empty({ text = 'Chưa có dữ liệu.', children }) {
  return <AntEmpty image={AntEmpty.PRESENTED_IMAGE_SIMPLE} description={text} style={{ padding: '20px 0' }}>{children}</AntEmpty>;
}

export function ErrorBox({ text }) {
  return text ? <Alert type="error" showIcon message={text} /> : null;
}

// Thông báo nhỏ góc trên: const [toast, showToast] = useToast(); showToast('Đã lưu') hoặc showToast('Lỗi…', true).
// Ant Design tự vẽ thông báo nên toast luôn là null (giữ lại để các màn cũ không phải sửa chỗ đặt {toast}).
export function useToast() {
  const { message } = App.useApp();
  return [null, (text, bad = false) => (bad ? message.error(text) : message.success(text))];
}
