import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import Icon from '../../components/common/Icon';
import { PageHeader, Tabs, Loading, Empty, ErrorBox, StatCard } from '../../components/common/ui';
import { ORDER_STATUS } from '../../constants/status';
import { vnd, date } from '../../utils/format';
import './BaoCao.css';

// Ngày dạng yyyy-mm-dd theo giờ máy (sv-SE in ngày đúng dạng này)
const isoDay = (d) => d.toLocaleDateString('sv-SE');
// Khoảng thời gian: back = số ngày lùi lại tính từ hôm nay (null = từ đầu tháng)
const RANGES = [
  { key: 'today', label: 'Hôm nay', back: 0 },
  { key: 'd7', label: '7 ngày qua', back: 6 },
  { key: 'd30', label: '30 ngày qua', back: 29 },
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
      <PageHeader
        title="Báo cáo kinh doanh"
        sub={report ? `Dữ liệu vận hành từ ${date(report.from)} đến ${date(report.to)}` : 'Tổng hợp doanh thu và số lượng đơn giặt của tiệm'}
      >
        <Tabs items={RANGES} value={range} onChange={setRange} />
      </PageHeader>

      <ErrorBox text={error} />
      {!report && !error && <Loading />}
      {report && <ReportBody report={report} />}
    </div>
  );
}

function ReportBody({ report }) {
  // TB mỗi lần thu tiền (cùng tập với doanh thu)
  const avgOrder = report.paidOrders ? report.revenue / report.paidOrders : 0;
  const statuses = Object.entries(report.ordersByStatus || {});
  const maxStatus = Math.max(1, ...statuses.map(([, n]) => n));
  // Số đơn có dùng từng dịch vụ
  const services = Object.entries(report.serviceOrders || {}).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxService = Math.max(1, ...services.map(([, v]) => v));
  const shippers = report.shipperDeliverySummaries || [];

  return (
    <>
      {/* 4 ô chỉ số sống còn (Scale & Proportion - Font số 32px đậm nét) */}
      <section className="bc-kpis">
        <StatCard
          label="Tổng doanh thu"
          figure={vnd(report.revenue)}
          sub={`Tiền đã thu từ ${report.paidOrders} đơn`}
          icon="card"
          variant="primary"
        />
        <StatCard
          label="Tổng số đơn giặt"
          figure={report.totalOrders}
          sub={`${report.completedOrders} đơn đã hoàn tất`}
          icon="orders"
        />
        <StatCard
          label="Giá trị TB / đơn"
          figure={vnd(avgOrder)}
          sub="Tính trên các đơn đã thu tiền"
          icon="chart"
        />
        <StatCard
          label="Khách hàng sử dụng"
          figure={report.servedCustomers}
          sub={`Có đơn trong khoảng · ${report.totalCustomers} tài khoản`}
          icon="users"
        />
      </section>

      <div className="bc-charts">
        {/* Biểu đồ cột: số đơn theo từng trạng thái */}
        <section className="card card-pad col bc-chart" style={{ flex: '3 1 440px' }}>
          <div className="row">
            <Icon name="chart" size={18} />
            <h3 className="section-title">Phân bố đơn hàng theo trạng thái</h3>
          </div>
          {statuses.length === 0 ? <Empty text="Chưa có đơn trong khoảng này." /> : (
            <div role="img" aria-label="Biểu đồ số đơn theo trạng thái" className="bc-cols" style={{ gridTemplateColumns: `repeat(${statuses.length}, minmax(0, 1fr))` }}>
              {statuses.map(([key, n]) => (
                <div key={key} className="col bc-colwrap">
                  <span className="xs b" style={{ color: 'var(--ink)' }}>{n}</span>
                  <div className="bc-bar-track">
                    <span className="bc-col" style={{ height: (n * 100 / maxStatus) + '%', background: barColor(key) }} />
                  </div>
                  <span className="xs bc-col-label">{ORDER_STATUS[key]?.label || key}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Dịch vụ được dùng nhiều nhất */}
        <section className="card card-pad col bc-chart" style={{ flex: '2 1 340px' }}>
          <div className="row">
            <Icon name="star" size={18} />
            <h3 className="section-title">Dịch vụ dùng nhiều nhất</h3>
          </div>
          {services.length === 0 && <Empty text="Chưa có số liệu." />}
          <div className="col" style={{ gap: 14, marginTop: 4 }}>
            {services.map(([name, value]) => (
              <div key={name} className="col" style={{ gap: 6 }}>
                <div className="row small bc-line">
                  <strong className="b">{name}</strong>
                  <strong className="small">{value} đơn</strong>
                </div>
                <div className="bc-track">
                  <div className="bc-fill" style={{ width: (value * 100 / maxService) + '%' }} />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Số đơn mỗi shipper đã lấy / giao trong khoảng thời gian */}
      {shippers.length > 0 && (
        <section className="card tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Shipper</th><th className="num">Đơn đã lấy</th><th className="num">Đơn đã giao</th></tr></thead>
            <tbody>
              {shippers.map(s => (
                <tr key={s.shipperId}><td className="b">{s.shipperName}</td><td className="num">{s.pickedUpOrders}</td><td className="num">{s.deliveredOrders}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </>
  );
}

// Màu cột lấy theo màu chuẩn của hệ thống trạng thái
function barColor(status) {
  const cls = ORDER_STATUS[status]?.cls;
  return cls ? `var(--${cls}-ink)` : 'var(--brand)';
}
