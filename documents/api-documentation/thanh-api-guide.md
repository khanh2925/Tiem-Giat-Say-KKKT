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

Kết quả: `201 Created`. Response không trả về password. `phoneNumber` là bắt buộc,
được bỏ khoảng trắng ở hai đầu và phải duy nhất trong toàn hệ thống (cả khách hàng
và nhân viên). Thiếu, rỗng hoặc trùng số điện thoại trả `400 Bad Request`.

### Xem hồ sơ

`GET /api/users/{id}`

Tài khoản không tồn tại trả `404 Not Found`.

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

Khi cập nhật số điện thoại, được giữ số hiện tại của chính tài khoản; số rỗng hoặc
đã thuộc tài khoản khác trả `400 Bad Request`. Bỏ qua `phoneNumber` để giữ nguyên số.

## 2. Quản lý và tra cứu khách hàng

- `GET /api/customers`: lấy tất cả khách hàng.
- `GET /api/customers?keyword=0901`: tìm theo tên, email hoặc số điện thoại.
- `GET /api/customers/{id}`: xem chi tiết.
- `POST /api/customers`: thêm khách hàng, body giống đăng ký và bắt buộc `email`, `password`, `name`, `phoneNumber`. Số điện thoại phải là duy nhất trong toàn hệ thống.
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

`deliveryAreaId` là bắt buộc và chỉ chấp nhận phường đang hoạt động.
Thiếu khu vực, khu vực không tồn tại hoặc tạm ngưng phục vụ trả `400 Bad Request`.
`GET /api/customers/{id}/addresses` với khách không tồn tại trả `404 Not Found`
và body `{"message":"Không tìm thấy khách hàng id = <id>"}`.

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
- Doanh thu trong kỳ là tổng `Payment.amount` của các thanh toán `SUCCESS`, lọc theo `paymentDate`.
- Số đơn theo trạng thái.
- Số lượng sử dụng theo dịch vụ và dịch vụ được dùng nhiều nhất.
- Số đơn mỗi shipper đã lấy và đã giao thành công trong kỳ.

Đơn chưa được tiếp nhận (`receivedDate = null`) không thuộc bất kỳ kỳ báo cáo đơn hàng nào.

Quy tắc lọc và các trường trong response:

- `totalOrders`, `completedOrders`, `ordersByStatus`: lọc theo `receivedDate`,
  bao gồm ngày `from` và toàn bộ ngày `to`. Đơn hủy vẫn thuộc thống kê trạng thái.
- `revenue`: chỉ cộng `Payment.amount` có `status = SUCCESS` và `paymentDate`
  trong kỳ; không cộng `Order.totalPrice`. Ngày nhận đơn và ngày thanh toán có
  thể thuộc hai kỳ khác nhau. Thanh toán chưa có ngày không được tính.
- `serviceQuantities`: tổng `OrderDetail.quantity` theo tên dịch vụ của các đơn
  đã tiếp nhận trong kỳ, loại đơn `CANCELLED`.
- `mostUsedService`, `mostUsedServiceQuantity`: tên và số lượng của dịch vụ có
  tổng số lượng lớn nhất; không xếp hạng theo doanh thu. Không có dịch vụ thì
  trả `null` và `0`.
- `shipperDeliverySummaries`: các mục gồm `shipperId`, `shipperName`,
  `pickedUpOrders`, `deliveredOrders`. Chỉ tính lượt có trạng thái `DELIVERED`
  và `deliveredAt` trong kỳ; `PICKUP` là lấy đồ, `RETURN` là giao trả đồ.
- `totalCustomers`, `activeCustomers`: số khách toàn hệ thống tại thời điểm
  gọi API, không phải số khách đăng ký trong kỳ.

Nếu bỏ `from` và `to`, hệ thống lấy từ ngày đầu tháng đến ngày hiện tại.
Khoảng ngày đảo ngược hoặc ngày sai định dạng trả `400 Bad Request`.

## Kết quả kiểm tra nhanh

Kiểm tra ngày 26/10/2026 bằng **JDK 21.0.12**, Maven 3.9.8.
Kết quả `mvn clean verify`: **BUILD SUCCESS**, **18 tests**, không lỗi, không bỏ qua.
Lệnh build và test dùng đúng JDK 21:

```powershell
$env:JAVA_HOME = 'C:\Program Files\Java\jdk-21.0.12'
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
mvn -version
mvn clean verify
```

Các kiểm thử tự động bao phủ thanh toán thành công, ngày biên báo cáo, đơn chưa
tiếp nhận, dịch vụ dùng nhiều nhất, thống kê shipper, số điện thoại, khu vực
giao nhận và phản hồi HTTP 404 khi tra cứu địa chỉ của khách không tồn tại.
Unit test và MockMvc không thay thế việc chạy lại toàn bộ API trên dữ liệu thật.
Kết quả API ngày 25/10/2026 trong bảng kiểm thử là lịch sử trước sửa; các ca bị
ảnh hưởng cần đối chiếu lại theo quy tắc trên, không dùng doanh thu cũ `505000`
làm kết quả mong đợi.
