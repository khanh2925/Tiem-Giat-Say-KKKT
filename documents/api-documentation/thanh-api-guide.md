# API hướng dẫn phần Thanh

Base URL: `http://localhost:8080`

Dữ liệu mẫu dùng trong hướng dẫn lấy từ [`database/sample-data/sample_data.sql`](../../database/sample-data/sample_data.sql). Sau khi chạy backend và nạp file SQL, có thể dùng khách hàng `1`, `2` và nhân viên `3`, `4` để test.

## 1. Đăng ký và hồ sơ cá nhân

### Đăng ký tài khoản khách hàng

`POST /api/auth/register`

```json
{
  "email": "khach.moi@example.com",
  "password": "123456",
  "name": "Nguyễn Khách Mới",
  "phoneNumber": "0909000000",
  "dateOfBirth": "2002-01-01"
}
```

Kết quả: `201 Created`. Response không trả về password.

### Xem hồ sơ

`GET /api/auth/register`

### Cập nhật hồ sơ

`PUT /api/users/{id}/profile`

```json
{
  "name": "Nguyễn Văn An cập nhật",
  "phoneNumber": "0901000001",
  "dateOfBirth": "2002-05-10",
  "password": "mat-khau-moi"
}
```

## 2. Quản lý và tra cứu khách hàng

- `GET /api/customers`: lấy tất cả khách hàng.
- `GET /api/customers?keyword=0901`: tìm theo tên, email hoặc số điện thoại.
- `GET /api/customers/{id}`: xem chi tiết.
- `POST /api/customers`: thêm khách hàng, body giống đăng ký và bắt buộc `email`, `password`, `name`.
- `PUT /api/customers/{id}`: cập nhật thông tin.
- `DELETE /api/customers/{id}`: ngưng hoạt động mềm, không xóa dữ liệu đơn hàng.

Địa chỉ của khách hàng:

- `GET /api/customers/{id}/addresses`
- `POST /api/customers/{id}/addresses`
- `DELETE /api/customers/{id}/addresses/{addressId}`

Body thêm địa chỉ:

```json
{
  "address": "12 Nguyễn Văn Lượng",
  "isDefault": true,
  "deliveryAreaId": 1
}
```

## 3. Quản lý và tra cứu nhân viên

- `GET /api/employees`
- `GET /api/employees?keyword=ship`
- `GET /api/employees/{id}`
- `POST /api/employees`
- `PUT /api/employees/{id}`
- `DELETE /api/employees/{id}`: chuyển nhân viên sang `INACTIVE`.

Body tạo nhân viên:

```json
{
  "email": "nhanvien.moi@kkkt.vn",
  "password": "123456",
  "name": "Nhân viên mới",
  "phoneNumber": "0908000000",
  "joinDate": "2026-10-24",
  "address": "Gò Vấp",
  "workStatus": "PROBATION",
  "shift": "AFTERNOON",
  "roleId": 2
}
```

`roleId`: `1` ADMIN, `2` STAFF, `3` SHIPPER theo file dữ liệu mẫu.

## 4. Quản lý giỏ dịch vụ

- `GET /api/carts/{customerId}`: xem giỏ, tự tạo giỏ nếu khách chưa có.
- `POST /api/carts/{customerId}/items`: thêm dịch vụ.
- `PUT /api/carts/{customerId}/items/{detailId}`: sửa số lượng.
- `DELETE /api/carts/{customerId}/items/{detailId}`: xóa một dòng.
- `DELETE /api/carts/{customerId}/items`: xóa toàn bộ giỏ.

Thêm dịch vụ:

```json
{
  "serviceId": 1,
  "quantity": 2
}
```

Chỉ dịch vụ đang hoạt động mới được thêm. Nếu thêm cùng một dịch vụ nhiều lần, hệ thống cộng dồn số lượng.

## 5. Báo cáo và thống kê

`GET /api/reports/summary?from=2026-10-01&to=2026-10-31`

Response gồm:

- Tổng số đơn và số đơn hoàn thành.
- Tổng khách hàng và khách hàng đang hoạt động.
- Doanh thu trong kỳ, không tính đơn hủy.
- Số đơn theo trạng thái.
- Doanh thu theo dịch vụ.

Nếu bỏ `from` và `to`, hệ thống lấy từ ngày đầu tháng đến ngày hiện tại.

## Kết quả kiểm tra nhanh

Đã build bằng JDK 24 với target Java 21, Maven báo `BUILD SUCCESS`. Các API đã kiểm tra thành công: `/api/test`, danh sách khách hàng, danh sách nhân viên, đăng ký tài khoản, CRUD giỏ dịch vụ và báo cáo tháng 10/2026.
