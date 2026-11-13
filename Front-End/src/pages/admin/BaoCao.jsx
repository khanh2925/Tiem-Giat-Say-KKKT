import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { ORDER_STATUS } from '../../constants/status';
import { vnd, date } from '../../utils/format';

// Ngày dạng yyyy-mm-dd theo giờ máy (sv-SE in ngày đúng dạng này)
const isoDay = (d) => d.toLocaleDateString('sv-SE');
// Khoảng thời gian: số ngày lùi lại tính từ hôm nay
const RANGES = [['today', 'Hôm nay', 0], ['d7', '7 ngày', 6], ['d30', '30 ngày', 29], ['month', 'Tháng này', null]];

const KPI_STYLE = { display: 'flex', flexDirection: 'column', gap: 8, padding: '16px 18px', borderRadius: 16, boxShadow: 'var(--shadow-md)' };

// Màn báo cáo: số liệu tổng, đơn theo trạng thái, dịch vụ doanh thu cao
export default function BaoCao() {
  const [range, setRange] = useState('d7');
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  // Gọi API mỗi khi đổi khoảng thời gian
  useEffect(() => {
    const today = new Date();
    const back = RANGES.find(r => r[0] === range)[2];
    const from = back === null ? new Date(today.getFullYear(), today.getMonth(), 1) : new Date(today.getTime() - back * 86400000);
    setReport(null);
    api.get(`/api/reports/summary?from=${isoDay(from)}&to=${isoDay(today)}`)
      .then(data => { setReport(data); setError(''); })
      .catch(e => setError(e.message));
  }, [range]);

  return (
    <div className="page">
      <div className="page-head">
        <h1>Tình hình kinh doanh</h1>
        <span className="spacer" />
        <div className="row" role="tablist" style={{ gap: 6, padding: 4, borderRadius: 999, background: 'var(--paper-2)' }}>
          {RANGES.map(([key, label]) => (
            <button key={key} role="tab" aria-selected={range === key} className="tab" onClick={() => setRange(key)}
              style={range === key ? { background: 'var(--accent)', color: '#fff' } : undefined}>{label}</button>
          ))}
        </div>
      </div>

      {error && <div className="empty err">{error}</div>}
      {!report && !error && <div className="empty">Đang tải…</div>}
      {report && <ReportBody report={report} />}
    </div>
  );
}

function ReportBody({ report }) {
  const avgOrder = report.totalOrders ? report.revenue / report.totalOrders : 0;
  const statuses = Object.entries(report.ordersByStatus);              // [["PENDING", 11], ...]
  const maxStatus = Math.max(1, ...statuses.map(([, n]) => n));
  const services = Object.entries(report.revenueByService).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxService = Math.max(1, ...services.map(([, v]) => v));

  return (
    <>
      <p className="small muted">Từ {date(report.from)} đến {date(report.to)}</p>

      {/* 4 ô số liệu */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
        <div style={{ ...KPI_STYLE, background: 'var(--grad-panel)', color: '#fff' }}>
          <span className="small b">Doanh thu</span><Fig>{vnd(report.revenue)}</Fig><span className="small">không tính đơn đã huỷ</span>
        </div>
        <div style={{ ...KPI_STYLE, background: 'var(--sun)', color: 'var(--accent-2)' }}>
          <span className="small b">Số đơn</span><Fig>{report.totalOrders}</Fig><span className="small">{report.completedOrders} đơn đã hoàn tất</span>
        </div>
        <div style={{ ...KPI_STYLE, background: 'var(--surface)', border: '1px solid var(--rule)' }}>
          <span className="small b">Giá trị TB/đơn</span><Fig>{vnd(avgOrder)}</Fig><span className="small muted">doanh thu chia số đơn</span>
        </div>
        <div style={{ ...KPI_STYLE, background: 'var(--grad-brand)', color: '#fff' }}>
          <span className="small b">Khách hàng</span><Fig>{report.totalCustomers}</Fig><span className="small">{report.activeCustomers} tài khoản đang hoạt động</span>
        </div>
      </section>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20 }}>
        {/* Biểu đồ cột: số đơn theo trạng thái, vẽ bằng div */}
        <section className="card card-pad col" style={{ flex: '3 1 420px', minWidth: 0, gap: 12 }}>
          <h3>Đơn theo trạng thái</h3>
          {statuses.length === 0 ? <div className="empty">Chưa có đơn trong khoảng này.</div> : (
            <div role="img" aria-label="Biểu đồ số đơn theo trạng thái" style={{ display: 'grid', gridTemplateColumns: `repeat(${statuses.length}, minmax(0, 1fr))`, gap: 10, height: 220, alignItems: 'end' }}>
              {statuses.map(([key, n]) => (
                <div key={key} className="col" style={{ height: '100%', justifyContent: 'flex-end', gap: 4, alignItems: 'center' }}>
                  <span className="xs muted">{n}</span>
                  <span style={{ width: '100%', maxWidth: 56, height: (n * 100 / maxStatus) + '%', minHeight: 4, borderRadius: '6px 6px 0 0', background: barColor(key) }} />
                  <span className="xs muted" style={{ textAlign: 'center', height: 32 }}>{ORDER_STATUS[key]?.label || key}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Dịch vụ có doanh thu cao nhất */}
        <section className="card card-pad col" style={{ flex: '2 1 320px', minWidth: 0, gap: 14 }}>
          <h3>Dịch vụ doanh thu cao</h3>
          {services.length === 0 && <div className="empty">Chưa có số liệu.</div>}
          {services.map(([name, value]) => (
            <div key={name} className="col" style={{ gap: 6 }}>
              <div className="row small" style={{ justifyContent: 'space-between' }}><strong className="b">{name}</strong><span>{vnd(value)}</span></div>
              <div style={{ height: 8, borderRadius: 999, background: 'var(--paper-2)' }}>
                <div style={{ height: '100%', width: (value * 100 / maxService) + '%', borderRadius: 999, background: 'var(--accent)' }} />
              </div>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}

// Số lớn trong ô số liệu
function Fig({ children }) {
  return <strong style={{ fontSize: 28, lineHeight: 1, fontWeight: 600 }}>{children}</strong>;
}

// Màu cột lấy theo màu chữ của chip trạng thái, vd st-process -> var(--st-process-ink)
function barColor(status) {
  const cls = ORDER_STATUS[status]?.cls;
  return cls ? `var(--${cls}-ink)` : 'var(--muted)';
}
