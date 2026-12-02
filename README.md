# Tiệm giặt sấy KKKT

Website quản lý dịch vụ giặt sấy và giao nhận đồ. Đồ án nhóm 15, môn Lập trình WWW (Java).

- Front-End: React 18 + JavaScript + Vite (thư mục `Front-End`)
- Back-End: Java 21, Spring Boot 3.5.7, Spring Data JPA + Spring Data MongoDB, REST API (thư mục `Back-End`)
- Database: **MariaDB** (CSDL quan hệ) + **MongoDB** (NoSQL), xem mục [Hai cơ sở dữ liệu](#hai-cơ-sở-dữ-liệu)

## Chạy Back-End

1. Cài JDK 21, MariaDB (11.7 trở lên) và MongoDB. MongoDB trên macOS:
   ```bash
   brew tap mongodb/brew && brew trust mongodb/brew
   brew install mongodb-community
   brew services start mongodb-community
   ```
   Windows: cài MongoDB Community Server (chọn "Install as a Service"). Xem dữ liệu bằng **MongoDB Compass**, kết nối `mongodb://localhost:27017`.
2. Dùng HeidiSQL mở và chạy lần lượt `database/schema/schema.sql`, rồi `database/sample-data/sample_data.sql`. Có thể chạy bằng MariaDB client:
   ```bash
   mariadb -u root -p < database/schema/schema.sql
   mariadb -u root -p < database/sample-data/sample_data.sql
   ```
   Schema tạo database `tiemgiatsaykkkt` và xóa/tạo lại các bảng, vì vậy chỉ chạy trên database mới hoặc khi chấp nhận xóa dữ liệu hiện có.
3. IntelliJ: **File → Open → `Back-End/pom.xml` → Open as Project**, đợi Maven tải thư viện.
4. Mở `Back-End/src/main/resources/application.properties`, sửa `username` / `password` cho đúng MariaDB trên máy. Schema đã tạo database và các bảng; Hibernate giữ `ddl-auto=update` để đồng bộ entity khi khởi động.
5. Tạo file `Back-End/.env` (đã có trong `.gitignore`, không push lên GitHub) với các key bí mật:
   ```properties
   GEMINI_API_KEY=key-của-bạn
   PAYOS_CLIENT_ID=client-id-payos
   PAYOS_API_KEY=api-key-payos
   PAYOS_CHECKSUM_KEY=checksum-key-payos
   ```
   (`GEMINI_API_KEY` lấy miễn phí ở https://aistudio.google.com cho khung chat AI; `PAYOS_*` lấy ở https://my.payos.vn cho thanh toán VietQR. Không ghi key vào `application.properties`.)
6. Chạy `TiemGiatSayKkktApplication`. Thấy `Started TiemGiatSayKkktApplication` là được.
7. Kiểm tra API tại `http://localhost:8080/api` và Swagger UI tại `http://localhost:8080/swagger-ui.html`.

Chạy test Back-End trong terminal:

```bash
cd Back-End
mvn test
```

## Hai cơ sở dữ liệu

| CSDL | Lưu gì | Vì sao chọn |
|---|---|---|
| **MariaDB** (`tiemgiatsaykkkt`) | Nghiệp vụ: đơn, khách, dịch vụ, thanh toán, giao nhận… + bảng `vector_store` cho tìm kiếm AI | Dữ liệu có quan hệ chặt, cần khóa ngoại và giao dịch; MariaDB 11.7 lưu được vector ngay trong bảng |
| **MongoDB** (`tiemgiatsaykkkt`) | `user_events`: hành vi khách (xem dịch vụ, thêm giỏ, đặt) cho gợi ý "Hay dùng"<br>`order_logs`: nhật ký đơn (đổi trạng thái, cân lại, thu tiền, shipper lấy/giao/hụt…) | Rất nhiều bản ghi nhỏ, chỉ ghi thêm, mỗi loại sự kiện có trường riêng; đọc theo dòng thời gian hoặc đếm bằng aggregation |

- Code MongoDB nằm ở `tracking/` (UserEvent) và `orderlog/` (OrderLog): `@Document` + `MongoRepository`, viết giống JPA.
- Hai CSDL không chung giao dịch: nhật ký đơn chỉ ghi sang MongoDB **sau khi** MariaDB lưu đơn thành công (`OrderLogService`). MongoDB tắt thì đơn vẫn chạy, chỉ thiếu nhật ký.
- MongoDB không cần dữ liệu mẫu: dùng web một lúc là có tracking và nhật ký.

## Chạy Front-End

Chạy Back-End trước (cổng 8080), rồi:

```bash
cd Front-End
npm install        # lần đầu, hoặc khi package.json đổi
npm run dev
```

Mở `http://localhost:5173`. Vite tự chuyển mọi lời gọi `/api/...` sang `localhost:8080` nên không vướng CORS.

- Khách: vào thẳng trang chủ. Quản lý / nhân viên / shipper: vào `http://localhost:5173/dang-nhap`, bấm nút tài khoản mẫu để điền sẵn (mật khẩu `123456`, cần đã chạy `sample_data.sql`).
- Thử trên điện thoại cùng Wi-Fi: `npm run dev -- --host`, mở địa chỉ `Network:` mà Vite in ra.
- Quy tắc giao diện (nút, màu, chữ, bố cục điện thoại): xem `Front-End/CHUAN_GIAO_DIEN.md` trước khi sửa màn nào.

## Sau khi `git pull`

- `package.json` đổi → chạy lại `npm install` trong `Front-End`.
- `entities/` đổi → chỉ cần chạy lại Back-End, Hibernate tự thêm cột (`ddl-auto=update`). Đổi tên hay xóa cột thì xóa database `tiemgiatsaykkkt` rồi chạy lại từ bước 5.
- Cột **đổi kiểu** thì Hibernate không tự sửa, phải chạy lệnh SQL. Hiện có: ảnh dịch vụ chọn từ máy cần `ALTER TABLE service MODIFY image_url LONGTEXT;`
- `database/sample-data/sample_data.sql` đổi → xóa database, chạy lại Back-End rồi chạy lại file SQL.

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

Viết code Back-End gọn, giống nhau:
- DTO / entity: chỉ khai báo field, thêm `@Getter @Setter` (Lombok), không viết getter/setter tay.
- Controller / service: field `private final`, thêm `@RequiredArgsConstructor`, không viết constructor gán tay.
- Lỗi: service `throw new IllegalArgumentException("câu tiếng Việt")` → 400; `ResourceNotFoundException` → 404. Mọi lỗi do `exceptions/GlobalExceptionHandler` xử lý, controller không `try/catch`.
- Tìm theo id, không có thì 404: `return ResponseEntity.of(Optional.ofNullable(service.findById(id)));`

Đăng nhập & phân quyền (gói `security`):
- Đăng nhập theo phiên: `POST /api/auth/login` lưu người dùng vào session (cookie `JSESSIONID`), `POST /api/auth/logout` xoá phiên. Chưa đăng nhập gọi API riêng tư → 401, sai vai trò → 403.
- Quyền theo đường dẫn khai báo một chỗ trong `security/SecurityConfig.java`. Thêm API mới thì thêm luật ở đó.
- Dữ liệu của khách (giỏ, đơn, địa chỉ, đánh giá, hỗ trợ, hồ sơ): controller gọi `me.checkCustomer(customerId)` / `me.checkSelf(id)` (`CurrentUser`). Không tin id trình duyệt gửi lên.
- Mật khẩu lưu dạng BCrypt (`User` tự băm khi lưu). DB cũ còn mật khẩu chữ thường thì bật app một lần là `PasswordMigration` băm lại.
- Test bằng Postman: chạy request đăng nhập trước (bộ của Khánh có sẵn `KH-00`), các request sau tự dùng cookie phiên.

## Tài khoản mẫu

Có sau khi chạy `sample_data.sql`, mật khẩu đều là `123456`. Trang đăng nhập nhân viên có nút điền sẵn.

| Vai trò | Đăng nhập | Vào trang |
|---|---|---|
| Quản lý | `admin@kkkt.vn` | `/dang-nhap` → `/admin` |
| Nhân viên quầy | `quay@kkkt.vn` | `/dang-nhap` → `/employee` |
| Shipper | `ship@kkkt.vn` | `/dang-nhap` → `/shipper` |
| Khách hàng | `an@gmail.com`, `binh@gmail.com`, `chi@gmail.com` | `/khach/dang-nhap` |

## Tài liệu cần đọc

| File | Nội dung |
|---|---|
| `documents/requirements/NghiepVu_ChucNang.md` | Nghiệp vụ: 31 use case, quy tắc R1–R14, quy trình trạng thái đơn |
| `Front-End/CHUAN_GIAO_DIEN.md` | Quy tắc giao diện: khung trang, màu, nút, chữ, bản điện thoại |
| `documents/api-documentation/` | Tài liệu API theo người |

## Quy trình đơn hàng (backend đã chặn, không đi tắt được)

`PENDING` (chờ tiếp nhận) → `PENDING_PAYMENT` (đang kiểm đồ, chốt giá) → `PROCESSING` (đang giặt) → `READY_FOR_PICKUP` (chờ trả) → `COMPLETED`.
Khách chọn riêng **cách gửi** (`isPickup`: shipper tới lấy / tự mang tới) và **cách nhận lại** (`isDelivery`: shipper giao về / tự tới lấy), kèm ngày + buổi lấy và ngày + buổi giao (cách nhau ≥ 2 buổi). Phí ship = phí phường × số chiều tận nhà.
Giao tận nhà: `READY_FOR_PICKUP` → `DELIVERING` (shipper bắt đầu giao) → `COMPLETED` (shipper xác nhận chuyển khoản) hoặc `SHIPPED` (đã giao, chưa thu) → thu tiền → `COMPLETED`. Giao hụt lần 1 → `FAILED` → hẹn giao lại; hụt lần 2 → khách tự tới quầy.

- **Thu tiền một lần, khi khách nhận lại đồ** (R9). Thu xong đơn tự hoàn tất; chưa thu thì không hoàn tất được.
- Đơn đã thu tiền không hủy được. `PUT /api/orders/{id}/status` chỉ cho đi tới bước kế, sai thì trả 400 kèm câu báo.
- Lỗi nghiệp vụ: trong service `throw new IllegalArgumentException("câu tiếng Việt")`, `GlobalExceptionHandler` tự trả 400 cho giao diện, không cần try/catch ở controller.

## Quy tắc làm việc nhóm

- Mỗi người cập nhật `main` mới nhất, tạo nhánh riêng cho công việc và tạo Pull Request về `main` sau khi hoàn tất.
- Trước khi tạo PR: chạy test Back-End, `npm run build` trong `Front-End`, rồi tự bấm thử luồng mình sửa.
- `entities/` dùng chung: cần thêm hay đổi thuộc tính thì bàn trong nhóm trước rồi mới sửa.
- Repository dùng chung (`ServiceRepository`, `CustomerRepository`, `EmployeeRepository`, `DeliveryAreaRepository`) đã có sẵn, dùng lại, không tạo trùng.
- API trả về đơn/đối tượng có quan hệ 2 chiều thì dùng DTO, không trả thẳng entity (tránh JSON lặp vô hạn).
- Test xong ghi kết quả vào file test API của nhóm (Google Sheets, tab của mình).

## Phân công (theo use case)

| Thành viên | Use case phụ trách |
|---|---|
| Phạm Quốc Khánh | Tạo đơn tại quầy, Đặt hàng, Quản lý đơn hàng, Quản lý phương thức thanh toán, Tra cứu đơn hàng, Tra cứu (chung); ghép code |
| Lê Thanh Kha | Quản lý giao nhận, Lấy hàng, Giao hàng, Tra cứu lịch sử giao hàng, Quản lý chương trình khuyến mãi, Tra cứu khuyến mãi |
| Huỳnh Hoài Thanh | Đăng ký tài khoản, Quản lý thông tin cá nhân, Quản lý khách hàng, Tra cứu khách hàng, Quản lý nhân viên, Tra cứu nhân viên, Quản lý giỏ dịch vụ, Báo cáo và thống kê |
| Chu Anh Khôi | Quản lý loại dịch vụ, Quản lý dịch vụ, Tra cứu dịch vụ, Đánh giá, Quản lý đánh giá, Tra cứu đánh giá, Tạo yêu cầu hỗ trợ, Xử lý yêu cầu hỗ trợ, Tra cứu yêu cầu hỗ trợ |
