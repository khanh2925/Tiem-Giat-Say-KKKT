# API Hướng Dẫn Phần Kha

Base URL: `http://localhost:8080`

- **Shipper:** Nhân viên `id = 4` (Tên: `Phạm Giao Hàng`, SĐT: `0902000002`, `role_id = 3`).
- **Khách hàng:** `id = 1` (`Nguyễn Văn An`), `id = 2` (`Trần Thị Bình`), Khách lẻ.
- **Đơn hàng:** `id = 1` (chờ lấy đồ), `id = 2` (chờ giao đồ), `id = 3` (đang xử lý).
- **Ca giao nhận:** `id = 1` (Sáng: 08:00 - 11:30), `id = 2` (Chiều: 14:00 - 17:00).
- **Khu vực phục vụ:** `id = 1` (Phường 1), `id = 2` (Phường 3), `id = 5` (Hạnh Thông).

---

## 1. UC22. Quản Lý Giao Nhận (Quản lý)

### 1.1. Khu vực giao nhận (Delivery Area - Phường phục vụ)

- `GET /api/delivery-areas`: Lấy danh sách tất cả các phường phục vụ.
- `GET /api/delivery-areas?activeOnly=true`: Chỉ lấy các phường đang hoạt động (`isActive = true`).
- `GET /api/delivery-areas/{id}`: Xem chi tiết một phường.
- `POST /api/delivery-areas`: Thêm phường mới.
- `PUT /api/delivery-areas/{id}`: Cập nhật tên, phí ship, trạng thái.
- `PUT /api/delivery-areas/{id}/toggle-active`: Bật/Tắt nhanh trạng thái hoạt động của phường (R14).
- `DELETE /api/delivery-areas/{id}`: Xóa phường (hệ thống chặn xóa nếu đã có đơn hàng liên kết).

#### Body thêm phường mới:
`POST /api/delivery-areas`
```json
{
  "name": "Quận 12",
  "feePerTurn": 10000.0,
  "isActive": true
}
```

#### Body cập nhật phường:
`PUT /api/delivery-areas/1`
```json
{
  "name": "Phường 1, Gò Vấp",
  "feePerTurn": 12000.0,
  "isActive": true
}
```

---

### 1.2. Ca / Buổi giao nhận (Delivery Session)

- `GET /api/delivery-sessions`: Lấy danh sách 3 ca giao nhận (Sáng, Chiều, Tối).
- `GET /api/delivery-sessions/{id}`: Xem chi tiết ca giao nhận.
- `PUT /api/delivery-sessions/{id}`: Cập nhật giờ ca hoặc Bật/Tắt ca.

#### Body cập nhật ca giao nhận:
`PUT /api/delivery-sessions/1`
```json
{
  "startTime": "08:00:00",
  "endTime": "11:30:00",
  "isActive": true
}
```

---

## 2. UC20. Quản Lý Chương Trình Khuyến Mãi (Quản lý)

- `GET /api/promotions`: Admin xem toàn bộ danh sách khuyến mãi (đang chạy, sắp tới, đã hết hạn).
- `GET /api/promotions/{id}`: Xem chi tiết khuyến mãi theo ID.
- `POST /api/promotions`: Thêm mới chương trình khuyến mãi.
- `PUT /api/promotions/{id}`: Cập nhật thông tin khuyến mãi.
- `PUT /api/promotions/{id}/toggle-active`: Bật/Tắt nhanh kích hoạt khuyến mãi.
- `DELETE /api/promotions/{id}`: Xóa khuyến mãi (chỉ cho phép xóa khi chưa có đơn hàng sử dụng).

#### Body tạo khuyến mãi mới:
`POST /api/promotions`
```json
{
  "name": "Giảm 20k đơn từ 5kg",
  "startDate": "2026-10-01",
  "endDate": "2026-10-31",
  "kg": 5,
  "discount": 20000,
  "active": true
}
```
*Quy tắc validate:* Tên không trùng, `endDate >= startDate`, `discount > 0`, `kg >= 0`.

#### Body cập nhật khuyến mãi:
`PUT /api/promotions/1`
```json
{
  "name": "Giảm 25k đơn từ 5kg",
  "startDate": "2026-10-01",
  "endDate": "2026-10-31",
  "kg": 5,
  "discount": 25000,
  "active": true
}
```

---

## 3. UC27. Tra Cứu Khuyến Mãi (Khách hàng & Khách vãng lai)

- `GET /api/promotions/active`: Khách hàng xem danh sách khuyến mãi đang còn hiệu lực hôm nay (`active = true` và `startDate <= today <= endDate`).
- `GET /api/promotions/active?kg=5`: Lọc các khuyến mãi thỏa mãn số kg quần áo của đơn hàng để áp dụng giảm giá trực tiếp vào bill.

#### Response mẫu:
```json
[
  {
    "id": 1,
    "name": "Giảm 25k đơn từ 5kg",
    "startDate": "2026-10-01",
    "endDate": "2026-10-31",
    "kg": 5,
    "discount": 25000.0,
    "active": true,
    "isValidNow": true
  }
]
```

---

## 4. UC12. Lấy Hàng (Nhân viên vận chuyển / Shipper)

### 4.1. Phân công lấy hàng cho Shipper
`POST /api/delivery-assignments`
```json
{
  "orderId": 1,
  "deliveryStaffId": 4,
  "deliverySessionId": 1,
  "deliveryAreaId": 2,
  "expectedDeliveryDate": "2026-10-25",
  "assignmentType": "PICKUP"
}
```

### 4.2. Shipper xem danh sách đơn cần lấy
`GET /api/delivery-assignments/my-tasks?staffId=4&type=PICKUP`

### 4.3. Shipper bấm "Bắt đầu chuyến"
`PUT /api/delivery-assignments/{id}/start?staffId=4`
- Trạng thái phân công chuyển sang `DELIVERING`.

### 4.4. Shipper xác nhận lấy đồ thành công tại nhà khách
`PUT /api/delivery-assignments/{id}/pickup-success?staffId=4`
```json
{
  "bagCount": 2,
  "imgUrl": "https://kkkt.vn/img/pickup-don1.jpg",
  "note": "Khách dặn giặt sấy nhanh trong ngày"
}
```
- Phân công chuyển sang `DELIVERED`, lưu ảnh túi đồ vào `DeliveryImage`.
- Trạng thái đơn hàng chuyển sang `PENDING_PAYMENT` (đã nhận đồ mang về tiệm chờ cân đo chốt giá).
- Tự động ghi số túi và ghi chú vào `Order.note`.

### 4.5. Báo cáo không lấy được đồ
`PUT /api/delivery-assignments/{id}/failed?staffId=4`
```json
{
  "reason": "Khách không có nhà, gọi 3 cuộc không nghe máy"
}
```
- Phân công chuyển `FAILED`, ghi log để nhân viên tiệm gọi lại hẹn ca khác.

---

## 5. UC13. Giao Hàng (Nhân viên vận chuyển / Shipper)

### 5.1. Phân công giao đồ cho Shipper
`POST /api/delivery-assignments`
```json
{
  "orderId": 3,
  "deliveryStaffId": 4,
  "deliverySessionId": 1,
  "deliveryAreaId": 2,
  "expectedDeliveryDate": "2026-10-25",
  "assignmentType": "RETURN"
}
```

### 5.2. Shipper xem danh sách đơn cần giao
`GET /api/delivery-assignments/my-tasks?staffId=4&type=RETURN`

### 5.3. Shipper bấm "Bắt đầu chuyến"
`PUT /api/delivery-assignments/{id}/start?staffId=4`
- Phân công chuyển sang `DELIVERING`.
- Đơn hàng chuyển sang `DELIVERING` để khách hàng theo dõi trực tiếp trên web.

### 5.4. Xác nhận giao hàng thành công & khách đã chuyển khoản
`PUT /api/delivery-assignments/{id}/deliver-success?staffId=4`
```json
{
  "isPaymentConfirmed": true,
  "imgUrl": "https://kkkt.vn/img/deliver-don3.jpg",
  "note": "Khách đã quét mã VietQR chuyển khoản đủ tiền"
}
```
- *Quy tắc R9 (Không nhận tiền mặt):* Shipper xác nhận khách chuyển khoản $\rightarrow$ đơn hàng cập nhật sang `COMPLETED`, thanh toán cập nhật sang `SUCCESS`, lưu ảnh bằng chứng vào `DeliveryImage`.

### 5.5. Báo cáo giao hàng không thành công (Xử lý quy tắc R11)
`PUT /api/delivery-assignments/{id}/failed?staffId=4`
```json
{
  "reason": "Khách đi vắng, gọi không nghe máy",
  "attemptCount": 1
}
```
- **Giao hụt lần 1:** Phân công `FAILED`, đơn mang về tiệm cất, ghi chú chờ hẹn lại ca sau.
- **Giao hụt lần 2 (`attemptCount = 2`):** Tự động hủy giao tận nhà (`receiverStreet = null`), chuyển trạng thái đơn hàng sang `READY_FOR_PICKUP` (khách tự đến quầy nhận đồ).

---

## 6. UC29. Tra Cứu Lịch Sử Giao Hàng (Shipper & Quản lý)

### 6.1. Tra cứu lịch sử với bộ lọc linh hoạt
`GET /api/delivery-assignments/history`
Các tham số lọc tùy chọn (Query Params):
- `staffId=4`: Lọc theo nhân viên giao hàng.
- `fromDate=2026-10-01&toDate=2026-10-31`: Lọc theo khoảng ngày.
- `sessionId=1`: Lọc theo ca làm việc.
- `type=PICKUP` hoặc `type=RETURN`: Lọc theo loại chuyến.
- `status=DELIVERED` hoặc `status=FAILED`: Lọc theo trạng thái hoàn tất.

### 6.2. Xem chi tiết một lượt phân công giao nhận
`GET /api/delivery-assignments/{id}`
- Trả về đầy đủ thông tin: Mã đơn, tên khách, SĐT, địa chỉ nhận/giao, shipper, ca, tổng tiền, ghi chú tiếp nhận, danh sách link ảnh bằng chứng.
