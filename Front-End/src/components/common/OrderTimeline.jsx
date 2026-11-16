import { useEffect, useState } from 'react';
import { Empty, Timeline, Typography } from 'antd';
import { api } from '../../services/api';
import { dateTime } from '../../utils/format';

// Màu chấm theo loại sự kiện: hụt / thất bại đỏ, tiền và giao xong xanh lá, còn lại xanh dương
const COLOR = { FAIL: 'red', PAYMENT: 'green', DELIVER: 'green', PICKUP: 'green', FEE: 'orange' };
const ROLE = { ADMIN: 'Quản lý', STAFF: 'Nhân viên', SHIPPER: 'Shipper', CUSTOMER: 'Khách' };

// Dòng thời gian của đơn: đọc nhật ký từ MongoDB qua GET /api/orders/{id}/logs, mới nhất ở trên.
// reloadKey đổi (vd. đơn vừa cập nhật) thì tải lại. showName=false: trang khách chỉ hiện vai trò, không hiện tên nhân viên.
export default function OrderTimeline({ orderId, reloadKey, showName = true }) {
  const [logs, setLogs] = useState(null);

  useEffect(() => {
    api.get(`/api/orders/${orderId}/logs`).then(setLogs).catch(() => setLogs([]));
  }, [orderId, reloadKey]);

  if (logs && logs.length === 0) return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có nhật ký" />;

  return (
    <Timeline style={{ marginTop: 8 }} pending={!logs && 'Đang tải…'} items={(logs || []).slice().reverse().map(l => ({
      color: COLOR[l.type] || 'blue',
      children: (
        <>
          <div>{l.message}</div>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {dateTime(l.at)}{l.actorRole && ` · ${ROLE[l.actorRole] || l.actorRole}${showName && l.actorName ? ' ' + l.actorName : ''}`}
          </Typography.Text>
        </>
      )
    }))} />
  );
}
