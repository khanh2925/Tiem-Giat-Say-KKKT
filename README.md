# Tiệm giặt sấy KKKT

Website quản lý dịch vụ giặt sấy và giao nhận đồ. Đồ án nhóm 15, môn Lập trình WWW (Java).

- Front-End: React + TypeScript + Vite (thư mục `Front-End`)
- Back-End: Java 21, Spring Boot 3.5.7, Spring Data JPA, REST API (thư mục `Back-End`)
- Database: MariaDB

## Chạy Back-End

1. Cài JDK 21 và MariaDB.
2. IntelliJ: **File → Open → `Back-End/pom.xml` → Open as Project**, đợi Maven tải thư viện.
3. Mở `Back-End/src/main/resources/application.properties`, sửa `username` / `password` cho đúng MariaDB trên máy. Database `tiemgiatsaykkkt` sẽ tự tạo khi chạy.
4. Chạy `TiemGiatSayKkktApplication`. Thấy `Started TiemGiatSayKkktApplication` là được.
5. Hibernate tự tạo bảng. Sau đó chạy `database/sample-data/sample_data.sql` trong HeidiSQL để có dữ liệu mẫu.
6. Kiểm tra: mở `http://localhost:8080/api/test`.

## Cấu trúc Back-End

```
vn.edu.iuh.tiemgiatsaykkkt
├── entities       class @Entity (bảng trong database)
├── enums          trạng thái, ca làm...
├── repositories   interface extends JpaRepository
├── services       nghiệp vụ: kiểm tra dữ liệu, tính tiền, đổi trạng thái
├── controllers    @RestController, trả JSON
└── dtos           request (dữ liệu gửi lên) / response (dữ liệu trả về)
```

Mẫu để làm theo: `ServiceCategory` (CRUD đơn giản) và `Order` (có DTO, nghiệp vụ, transaction).

## Quy tắc làm việc nhóm

- Mỗi người làm trên nhánh riêng: `feature/ten-chuc-nang`, xong tạo Pull Request vào `main`.
- **Không sửa file trong `entities/`**. Cần thêm hay đổi thuộc tính thì báo Khánh.
- Repository dùng chung (`ServiceRepository`, `CustomerRepository`, `EmployeeRepository`, `DeliveryAreaRepository`) đã có sẵn, dùng lại, không tạo trùng.
- API trả về đơn/đối tượng có quan hệ 2 chiều thì dùng DTO, không trả thẳng entity (tránh JSON lặp vô hạn).
- Test xong ghi kết quả vào file test API của nhóm (Google Sheets, tab của mình).

## Phân công

| Thành viên | Phần phụ trách |
|---|---|
| Phạm Quốc Khánh | Đơn hàng, chi tiết đơn, tiếp nhận đồ (ảnh, thêm/bỏ dịch vụ), thanh toán, phương thức thanh toán; ghép code |
| Huỳnh Hoài Thanh | Tài khoản: đăng ký, đăng nhập, khách hàng, nhân viên, vai trò, địa chỉ |
| Lê Thanh Kha | Loại dịch vụ, dịch vụ, khuyến mãi, giỏ dịch vụ, đánh giá, báo cáo |
| Chu Anh Khôi | Giao nhận (khu vực, khung giờ, phân công, ảnh giao), yêu cầu hỗ trợ |
