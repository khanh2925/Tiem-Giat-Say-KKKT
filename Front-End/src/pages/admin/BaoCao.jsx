import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader, Tabs, Loading, Empty, ErrorBox } from '../../components/common/ui';
import { ORDER_STATUS } from '../../constants/status';
import { vnd, date } from '../../utils/format';
import './BaoCao.css';

// Ngày dạng yyyy-mm-dd theo giờ máy (sv-SE in ngày đúng dạng này)
const isoDay = (d) => d.toLocaleDateString('sv-SE');
// Khoảng thời gian: back = số ngày lùi lại tính từ hôm nay (null = từ đầu tháng)
const RANGES = [
  { key: 'today', label: 'Hôm nay', back: 0 },
  { key: 'd7', label: '7 ngày', back: 6 },
  { key: 'd30', label: '30 ngày', back: 29 },
  { key: 'month', label: 'Tháng này', back: null }
];

// Màn báo cáo: số liệu tổng, đơn theo trạng thái, dịch vụ doanh thu cao
export default function BaoCao() {
  const [range, setRange] = useState('d7');
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  // Gọi API mỗi khi đổi khoảng thời gian
  useEffect(() => {
    const today = new Date();
    const back = RANGES.find(r => r.key === range).back;
    const from = back === null ? new Date(today.getFullYear(), today.getMonth(), 1) : new Date(today.getTime() - back * 86400000);
    setReport(null);
    api.get(`/api/reports/summary?from=${isoDay(from)}&to=${isoDay(today)}`)
      .then(data => { setReport(data); setError(''); })
      .catch(e => setError(e.message));
  }, [range]);

  return (
    <div className="page">
      <PageHeader title="Báo cáo" sub={report ? `Tình hình kinh doanh từ ${date(report.from)} đến ${date(report.to)}` : 'Tình hình kinh doanh của tiệm'}>
        <Tabs items={RANGES} value={range} onChange={setRange} />
      </PageHeader>

      <ErrorBox text={error} />
      {!report && !error && <Loading />}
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
      {/* 4 ô số liệu */}
      <section className="bc-kpis">
        <div className="bc-kpi bc-panel">
          <span className="small b">Doanh thu</span><strong>{vnd(report.revenue)}</strong><span className="small">không tính đơn đã hủy</span>
        </div>
        <div className="bc-kpi bc-sun">
          <span className="small b">Số đơn</span><strong>{report.totalOrders}</strong><span className="small">{report.completedOrders} đơn đã hoàn tất</span>
        </div>
        <div className="bc-kpi bc-plain">
          <span className="small b">Giá trị TB/đơn</span><strong>{vnd(avgOrder)}</strong><span className="small muted">doanh thu chia số đơn</span>
        </div>
        <div className="bc-kpi bc-brand">
          <span className="small b">Khách hàng</span><strong>{report.totalCustomers}</strong><span className="small">{report.activeCustomers} tài khoản đang hoạt động</span>
        </div>
      </section>

      <div className="bc-charts">
        {/* Biểu đồ cột: số đơn theo trạng thái, vẽ bằng div */}
        <section className="card card-pad col bc-chart" style={{ flex: '3 1 420px' }}>
          <h3 className="section-title">Đơn theo trạng thái</h3>
          {statuses.length === 0 ? <Empty text="Chưa có đơn trong khoảng này." /> : (
            <div role="img" aria-label="Biểu đồ số đơn theo trạng thái" className="bc-cols" style={{ gridTemplateColumns: `repeat(${statuses.length}, minmax(0, 1fr))` }}>
              {statuses.map(([key, n]) => (
                <div key={key} className="col bc-colwrap">
                  <span className="xs muted">{n}</span>
                  <span className="bc-col" style={{ height: (n * 100 / maxStatus) + '%', background: barColor(key) }} />
                  <span className="xs muted bc-col-label">{ORDER_STATUS[key]?.label || key}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Dịch vụ có doanh thu cao nhất */}
        <section className="card card-pad col bc-chart" style={{ flex: '2 1 320px' }}>
          <h3 className="section-title">Dịch vụ doanh thu cao</h3>
          {services.length === 0 && <Empty text="Chưa có số liệu." />}
          {services.map(([name, value]) => (
            <div key={name} className="col" style={{ gap: 6 }}>
              <div className="row small bc-line"><strong className="b">{name}</strong><span>{vnd(value)}</span></div>
              <div className="bc-track"><div className="bc-fill" style={{ width: (value * 100 / maxService) + '%' }} /></div>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}

// Màu cột lấy theo màu chữ của chip trạng thái, vd st-process -> var(--st-process-ink)
function barColor(status) {
  const cls = ORDER_STATUS[status]?.cls;
  return cls ? `var(--${cls}-ink)` : 'var(--muted)';
}
