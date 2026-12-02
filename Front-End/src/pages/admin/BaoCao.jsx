import { useEffect, useState } from 'react';
import { Card, Col, DatePicker, Flex, Progress, Row, Table, Typography } from 'antd';
import dayjs from 'dayjs';
import { api } from '../../services/api';
import { PageHeader, Tabs, Loading, Empty, ErrorBox, StatCard } from '../../components/common/ui';
import StatusChip from '../../components/common/StatusChip';
import { ORDER_STATUS } from '../../constants/status';
import { vnd, date } from '../../utils/format';

// Ngày dạng yyyy-mm-dd theo giờ máy (sv-SE in ngày đúng dạng này)
const isoDay = (d) => d.toLocaleDateString('sv-SE');
// Khoảng thời gian: back = số ngày lùi lại tính từ hôm nay (null = từ đầu tháng, custom = tự chọn)
const RANGES = [
  { key: 'today', label: 'Hôm nay', back: 0 },
  { key: 'd7', label: '7 ngày qua', back: 6 },
  { key: 'd30', label: '30 ngày qua', back: 29 },
  { key: 'month', label: 'Tháng này', back: null },
  { key: 'custom', label: 'Tuỳ chọn' }
];
// Khung biểu đồ: kéo tới đáy màn hình, trừ hàng ô số liệu phía trên
const CHART = { height: 'calc(100dvh - 276px)', minHeight: 260, display: 'flex', flexDirection: 'column' };
const CHART_BODY = { body: { flex: 1, overflowY: 'auto' } };

// Báo cáo: số liệu tổng, đơn theo trạng thái, dịch vụ dùng nhiều, lượt của shipper
export default function BaoCao() {
  const [range, setRange] = useState('d7');
  const [customDates, setCustomDates] = useState([dayjs().subtract(6, 'day'), dayjs()]);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  // Gọi API mỗi khi đổi khoảng thời gian hoặc khoảng ngày tuỳ chọn
  const load = () => {
    let fromStr, toStr;
    if (range === 'custom') {
      if (!customDates?.[0] || !customDates?.[1]) return Promise.resolve();
      fromStr = customDates[0].format('YYYY-MM-DD');
      toStr = customDates[1].format('YYYY-MM-DD');
    } else {
      const today = new Date();
      const back = RANGES.find(r => r.key === range).back;
      const from = back === null
        ? new Date(today.getFullYear(), today.getMonth(), 1)
        : new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);
      fromStr = isoDay(from);
      toStr = isoDay(today);
    }
    return api.get(`/api/reports/summary?from=${fromStr}&to=${toStr}`)
      .then(data => { setReport(data); setError(''); })
      .catch(e => { setError(e.message); return false; });
  };
  useEffect(() => { setReport(null); load(); }, [range, customDates]);

  return (
    <div className="page">
      <PageHeader title="Báo cáo kinh doanh" sub={report && `${date(report.from)} – ${date(report.to)}`} onRefresh={load}>
        <Flex gap={8} align="center" wrap>
          <Tabs items={RANGES} value={range} onChange={setRange} />
          {range === 'custom' && (
            <DatePicker.RangePicker format="DD/MM/YYYY" allowClear={false} value={customDates}
              onChange={v => v && setCustomDates(v)} aria-label="Chọn khoảng ngày báo cáo" />
          )}
        </Flex>
      </PageHeader>

      <ErrorBox text={error} />
      {!report && !error && <Loading />}
      {report && <ReportBody report={report} />}
    </div>
  );
}

function ReportBody({ report }) {
  // TB mỗi đơn hoàn tất (cùng tập với doanh thu)
  const completedCount = report.completedOrders || 0;
  const otherOrdersCount = Math.max(0, (report.totalOrders || 0) - completedCount);
  const avgOrder = completedCount ? report.revenue / completedCount : 0;
  const statuses = Object.entries(report.ordersByStatus || {});
  const maxStatus = Math.max(1, ...statuses.map(([, n]) => n));
  // Số đơn có dùng từng dịch vụ
  const services = Object.entries(report.serviceOrders || {}).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxService = Math.max(1, ...services.map(([, v]) => v));
  const shippers = report.shipperDeliverySummaries || [];

  // Một dòng thanh ngang: nhãn bên trái, thanh tỉ lệ, số bên phải
  const bar = (key, label, n, max, color, unit = '') => (
    <Flex key={key} vertical gap={2}>
      <Flex justify="space-between" align="center">{label}<Typography.Text strong>{n}{unit}</Typography.Text></Flex>
      <Progress percent={n * 100 / max} showInfo={false} strokeColor={color} style={{ margin: 0 }} />
    </Flex>
  );

  return (
    <>
      {/* 4 ô chỉ số chính */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} xl={6}><StatCard label="Tổng doanh thu" figure={vnd(report.revenue)} sub={`Chỉ tính từ ${completedCount} đơn hoàn tất`} icon="card" variant="primary" /></Col>
        <Col xs={24} sm={12} xl={6}><StatCard label="Tổng số đơn giặt" figure={report.totalOrders} sub={report.totalOrders ? `${completedCount} hoàn tất · ${otherOrdersCount} đơn trạng thái khác` : 'Chưa có đơn trong khoảng này'} icon="orders" /></Col>
        <Col xs={24} sm={12} xl={6}><StatCard label="Giá trị TB / đơn" figure={vnd(avgOrder)} sub="Tính trên các đơn đã hoàn tất" icon="chart" /></Col>
        <Col xs={24} sm={12} xl={6}><StatCard label="Khách hàng đặt đơn" figure={report.servedCustomers} sub={`Đã đặt đơn trong kỳ (hệ thống có ${report.totalCustomers} tài khoản)`} icon="users" /></Col>
      </Row>

      {/* Các khung cao bằng nhau tới đáy màn hình */}
      <Flex gap={20} wrap>
        <Card title="Đơn theo trạng thái" style={{ ...CHART, flex: '3 1 380px' }} styles={CHART_BODY}>
          {statuses.length === 0 ? <Empty text="Chưa có đơn trong khoảng này." /> : (
            <Flex vertical gap={12}>
              {statuses.map(([key, n]) => bar(key, <StatusChip status={key} />, n, maxStatus, ORDER_STATUS[key] ? `var(--${ORDER_STATUS[key].cls}-ink)` : undefined))}
            </Flex>
          )}
        </Card>

        <Card title="Dịch vụ dùng nhiều nhất" style={{ ...CHART, flex: '2 1 320px' }} styles={CHART_BODY}>
          {services.length === 0 ? <Empty text="Chưa có số liệu." /> : (
            <Flex vertical gap={12}>
              {services.map(([name, value]) => bar(name, <Typography.Text strong ellipsis>{name}</Typography.Text>, value, maxService, undefined, ' đơn'))}
            </Flex>
          )}
        </Card>

        {/* Số đơn mỗi shipper đã lấy / giao trong khoảng thời gian */}
        {shippers.length > 0 && (
          <Card title="Shipper" style={{ ...CHART, flex: '2 1 320px', overflow: 'hidden' }} styles={{ body: { padding: 0 } }}>
            <Table rowKey="shipperId" size="small" pagination={false} dataSource={shippers} scroll={{ y: 'calc(100dvh - 374px)' }} columns={[
              { title: 'Shipper', dataIndex: 'shipperName', render: (n) => <Typography.Text strong>{n}</Typography.Text> },
              { title: 'Đã lấy', dataIndex: 'pickedUpOrders', align: 'right', width: 90 },
              { title: 'Đã giao', dataIndex: 'deliveredOrders', align: 'right', width: 90 }
            ]} />
          </Card>
        )}
      </Flex>
    </>
  );
}
