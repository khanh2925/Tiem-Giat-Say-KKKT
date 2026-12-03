# Tiệm giặt sấy KKKT

Website quản lý tiệm giặt sấy có giao nhận tận nhà: khách đặt lịch online, quầy tạo đơn và kiểm đồ, shipper lấy và giao đồ, quản lý xem báo cáo. Đồ án nhóm 15, môn Lập trình WWW (Java).

| Phần | Công nghệ |
|---|---|
| Back-End | Java 21, Spring Boot 3.5.7, Spring Data JPA, Spring Data MongoDB, Spring Security (đăng nhập theo phiên), Spring AI (Gemini), springdoc OpenAPI |
| Front-End | React 18, Vite, Ant Design |
| CSDL | MariaDB 11.7+ (nghiệp vụ, vector AI) và MongoDB 7+ (nhật ký đơn, hành vi khách) |
| Thanh toán | Tiền mặt, PayOS (VietQR) |

## 1. Cài đặt

Cần cài sẵn:

- JDK 21 và Maven 3.9+ (hoặc IntelliJ IDEA, đã kèm Maven)
- Node.js 18+
- MariaDB 11.7 trở lên (bản cũ hơn không có kiểu VECTOR cho khung chat AI)
- MongoDB Community 7+ và `mongosh`

MongoDB trên macOS:

```bash
brew tap mongodb/brew && brew install mongodb-community mongosh
```

```bash
brew services start mongodb-community
```

Trên Windows: cài MongoDB Community Server (chọn "Install as a Service"), kèm MongoDB Shell và MongoDB Compass.

## 2. Tạo cơ sở dữ liệu và dữ liệu mẫu

Chạy ở thư mục gốc dự án, theo đúng thứ tự:

```bash
mariadb -u root -p < database/schema/schema.sql
```

```bash
mariadb -u root -p < database/sample-data/sample_data.sql
```

```bash
mongosh tiemgiatsaykkkt database/sample-data/mongo_seed.js
```

- `schema.sql` tạo database `tiemgiatsaykkkt` và **xóa rồi tạo lại** 22 bảng. Chỉ chạy trên máy chưa có dữ liệu cần giữ.
- `sample_data.sql` nạp dữ liệu nghiệp vụ. Ngày giờ tính theo **ngày chạy file**, nên lúc nào nạp thì shipper cũng có việc hôm nay và báo cáo có doanh thu gần đây.
- `mongo_seed.js` nạp nhật ký đơn và hành vi khách khớp với từng đơn bên MariaDB. **Chạy cùng ngày** với `sample_data.sql`. Muốn làm mới dữ liệu thì chạy lại cả hai file.
- Dùng HeidiSQL hoặc DBeaver thì mở và chạy lần lượt hai file `.sql`. Dùng Compass thì mở tab `mongosh` và gõ `load("đường-dẫn/mongo_seed.js")` trong database `tiemgiatsaykkkt`.

## 3. Chạy Back-End

1. Tạo file `Back-End/.env` (đã có trong `.gitignore`, không đẩy lên GitHub):
   ```properties
   GEMINI_API_KEY=key-của-bạn
   PAYOS_CLIENT_ID=client-id
   PAYOS_API_KEY=api-key
   PAYOS_CHECKSUM_KEY=checksum-key
   ```
   - `GEMINI_API_KEY` (miễn phí ở https://aistudio.google.com): bắt buộc, dùng cho khung chat AI.
   - `PAYOS_*` (https://my.payos.vn): thiếu thì app vẫn chạy, chỉ không tạo được mã VietQR.
2. Sửa `spring.datasource.username` / `password` trong `Back-End/src/main/resources/application.properties` cho đúng MariaDB trên máy (mặc định `root` / `sapassword`).
3. Chạy app:
   ```bash
   cd Back-End && mvn spring-boot:run
   ```
   Hoặc trong IntelliJ: **File → Open → `Back-End/pom.xml` → Open as Project**, rồi chạy `TiemGiatSayKkktApplication`. Thấy `Started TiemGiatSayKkktApplication` là được.

Back-End chạy ở `http://localhost:8080`. Tài liệu API (Swagger UI): `http://localhost:8080/swagger-ui.html`.

## 4. Chạy Front-End

Chạy Back-End trước, rồi:

```bash
cd Front-End && npm install && npm run dev
```

Mở `http://localhost:5173`. Vite chuyển mọi lời gọi `/api/...` sang cổng 8080 nên không vướng CORS. Thử trên điện thoại cùng Wi-Fi: `npm run dev -- --host` rồi mở địa chỉ `Network:` mà Vite in ra.

## 5. Bản deploy trên VPS

Bản chạy thử: **http://160.236.192.233:8088** (http thường, chưa có tên miền). Dữ liệu và tài khoản giống dữ liệu mẫu ở mục 6.

Toàn bộ nằm trong thư mục `/opt/kkkt` trên VPS, chạy bằng Docker Compose, gồm 4 container:

| Container | Image | Việc |
|---|---|---|
| `web` | `nginx:alpine` | Phục vụ Front-End đã build (`web/`), chuyển `/api/...` sang `api` giống Vite lúc dev. Mở ra ngoài ở cổng 8088 |
| `api` | `eclipse-temurin:21-jre` | Chạy `app.jar` (Back-End đã build), đọc `.env` (key Gemini, PayOS, VNPay) |
| `db` | `mariadb:11.8` | MariaDB, chỉ dùng trong mạng nội bộ của Docker |
| `mongo` | `mongo:7` | MongoDB, chỉ dùng trong mạng nội bộ của Docker |

Không sửa code hay `application.properties` để deploy: địa chỉ CSDL được đổi lúc chạy bằng tham số `--spring.datasource.url=jdbc:mariadb://db:3306/...` và `--spring.data.mongodb.uri=mongodb://mongo:27017/...`. Link trả về của PayOS và VNPay đặt qua biến môi trường theo địa chỉ VPS.

Cập nhật bản mới:

1. Build ở máy: `cd Back-End && mvn -DskipTests package` và `cd Front-End && npm run build`.
2. Chép `Back-End/target/tiemgiatsaykkkt-0.0.1-SNAPSHOT.jar` lên VPS thành `/opt/kkkt/app.jar`, chép nội dung `Front-End/dist/` vào `/opt/kkkt/web/`.
3. Trên VPS:
   ```bash
   cd /opt/kkkt && docker compose restart api web
   ```

Nạp lại dữ liệu mẫu (chép `sample_data.sql`, `mongo_seed.js` vào `/opt/kkkt/db/` trước):

```bash
cd /opt/kkkt && docker compose exec -T db mariadb -uroot -psapassword < db/sample_data.sql && docker compose exec -T mongo mongosh --quiet tiemgiatsaykkkt < db/mongo_seed.js && docker compose restart api
```

Xem log Back-End:

```bash
cd /opt/kkkt && docker compose logs -f api
```

## 6. Tài khoản mẫu

Mật khẩu mọi tài khoản: `123456`.

| Vai trò | Tài khoản | Đăng nhập ở |
|---|---|---|
| Quản lý | `admin@kkkt.vn` | `/dang-nhap` |
| Nhân viên quầy | `quay@kkkt.vn` (ca sáng), `quay2@kkkt.vn` (ca chiều), `quay3@kkkt.vn` (ca tối) | `/dang-nhap` |
| Shipper | `ship@kkkt.vn`, `ship2@kkkt.vn`, `ship3@kkkt.vn` (thử việc), `ship4@kkkt.vn` | `/dang-nhap` |
| Khách hàng | `an@gmail.com`, `binh@gmail.com`, `chi@gmail.com` và 14 khách khác | `/khach/dang-nhap` |

`hung.shipper@kkkt.vn` (đã nghỉ việc) và `han.chau@gmail.com` (bị khóa) không đăng nhập được, dùng để thử chặn tài khoản.

Dữ liệu mẫu có sẵn để demo:

| Nội dung | Số lượng |
|---|---|
| Dịch vụ | 56 dịch vụ, 10 loại (1 dịch vụ tạm ngưng) |
| Khách hàng | 18 khách, 20 địa chỉ ở 6 khu vực giao nhận (1 khu vực tạm ngưng) |
| Đơn hàng | 94 đơn trong 78 ngày gần nhất: 72 hoàn tất, 4 hủy, còn lại đang chạy ở đủ các bước |
| Giao nhận | 95 lượt lấy / giao, có lượt hụt, lượt hôm nay và ngày mai |
| Thanh toán | 72 lần thu (Tiền mặt và PayOS), khoảng 15,6 triệu đồng |
| Khác | 45 đánh giá (1 bị ẩn), 8 yêu cầu hỗ trợ đủ trạng thái, 3 khuyến mãi |
| MongoDB | 666 dòng nhật ký đơn, khoảng 620 hành vi khách |

Một vài tình huống đã dựng sẵn: shipper `ship@kkkt.vn` có lượt lấy và giao hôm nay; 1 đơn đang giao; 1 đơn giao hụt chờ hẹn lại; 1 đơn giao hụt 2 lần chuyển về quầy; 1 đơn để quá 30 ngày chưa lấy; 1 đơn lấy hụt 2 lần bị hủy.

## 7. Kiểm thử

Test Back-End (JUnit 5 + Mockito, gồm test service và controller, có cả trường hợp lỗi):

```bash
cd Back-End && mvn test
```

Kết quả gần nhất: 191 test, không lỗi. Test không cần MariaDB hay MongoDB đang chạy.

Test API bằng Postman: các bộ request nằm trong `postman/collections/`, mỗi thành viên một bộ (`KH-` Khánh, `KA-` Kha, `TH-` Thanh, `KO-` Khôi). Mở thư mục dự án bằng Postman Desktop (Local workspace), chạy request đăng nhập đầu bộ trước, các request sau tự dùng cookie phiên.

## 8. Hai cơ sở dữ liệu

| CSDL | Lưu gì | Vì sao |
|---|---|---|
| MariaDB `tiemgiatsaykkkt` | Đơn, khách, dịch vụ, thanh toán, giao nhận, khuyến mãi, hỗ trợ, đánh giá; bảng `vector_store` cho tìm kiếm AI | Dữ liệu có quan hệ chặt, cần khóa ngoại và giao dịch |
| MongoDB `tiemgiatsaykkkt` | `order_logs`: nhật ký từng đơn (đổi trạng thái, cân lại, phân công, lấy / giao / hụt, thu tiền)<br>`user_events`: hành vi khách (xem, thêm giỏ, đặt) cho mục gợi ý "Hay dùng" | Nhiều bản ghi nhỏ, chỉ ghi thêm, mỗi loại sự kiện có trường riêng |

Hai CSDL không chung giao dịch: nhật ký chỉ ghi sang MongoDB sau khi MariaDB lưu thành công (`OrderLogService`). MongoDB tắt thì đơn vẫn chạy, chỉ thiếu nhật ký.

## 9. Quy trình đơn hàng

`PENDING` (chờ tiếp nhận) → `PENDING_PAYMENT` (đã nhận, chờ kiểm) → `PROCESSING` (đang giặt sấy) → `READY_FOR_PICKUP` (đã xong, chờ nhận) → `COMPLETED`.

- Khách chọn riêng cách gửi đồ (shipper tới lấy hoặc tự mang tới) và cách nhận lại (shipper giao về hoặc tự tới quầy). Phí ship = phí khu vực × số chiều tận nhà.
- Giao tận nhà: `READY_FOR_PICKUP` → `DELIVERING` → `COMPLETED` khi shipper thu tiền mặt hoặc khách quét PayOS. Giao hụt lần 1 → `FAILED`, hẹn giao lại; hụt lần 2 → bỏ chiều giao, khách tự tới quầy.
- Lấy đồ hụt 2 lần thì tiệm hủy đơn.
- Thu tiền một lần, lúc khách nhận lại đồ; thu xong đơn tự hoàn tất. Đơn đã giặt hoặc đã thu tiền không hủy được.
- Back-End chặn mọi bước đi tắt, lỗi nghiệp vụ trả 400 kèm câu tiếng Việt.

## 10. Cấu trúc mã nguồn

```
Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt
├── controllers    @RestController, trả JSON qua DTO
├── services       nghiệp vụ: kiểm tra, tính tiền, đổi trạng thái
├── repositories   Spring Data JPA
├── entities       bảng MariaDB
├── dtos           request / response
├── security       đăng nhập theo phiên, phân quyền (SecurityConfig, CurrentUser)
├── orderlog       nhật ký đơn (MongoDB)
├── tracking       hành vi khách, gợi ý dịch vụ (MongoDB)
├── ai             khung chat AI (Spring AI + Gemini)
├── configurations cấu hình PayOS, web
└── exceptions     GlobalExceptionHandler: 400 / 401 / 403 / 404

Front-End/src
├── pages          customer, staff (quầy, shipper), admin, auth
├── components     phần dùng chung
├── services       gọi API (api.js)
└── utils          định dạng tiền, số lượng, ngày
database           schema.sql, sample_data.sql, mongo_seed.js
postman            bộ request test API
documents          nghiệp vụ, thiết kế CSDL, UML, báo cáo, nhật ký AI
```

Phân quyền: chưa đăng nhập gọi API riêng tư trả 401, sai vai trò trả 403. Luật theo đường dẫn khai báo một chỗ trong `security/SecurityConfig.java`; dữ liệu của khách luôn kiểm qua `CurrentUser`, không tin id trình duyệt gửi lên. Mật khẩu lưu dạng BCrypt.

## 11. Tài liệu

| File | Nội dung |
|---|---|
| `documents/requirements/NghiepVu_ChucNang.md` | Nghiệp vụ, use case, quy tắc R1–R17 |
| `ho-so-nop/README.md` | Danh mục hồ sơ nộp (đối chiếu 5 mục cô yêu cầu) |
| `ho-so-nop/BaoCao_Nhom15_KKKT.pdf` | Báo cáo đồ án |
| `ho-so-nop/NhatKyAI_Nhom15_KKKT.docx` | Nhật ký sử dụng AI và báo cáo tự đánh giá |
| `documents/ai/HuongDan_SpringAI.md` | Khung chat AI: cấu hình, cách hoạt động |
| `Front-End/CHUAN_GIAO_DIEN.md` | Quy tắc giao diện |

## 12. Thành viên

| Thành viên | Phụ trách |
|---|---|
| Phạm Quốc Khánh (nhóm trưởng) | Tạo đơn tại quầy, đặt hàng, quản lý đơn, phương thức thanh toán, tra cứu đơn; ghép code |
| Lê Thanh Kha | Giao nhận (phân công, lấy, giao, lịch sử), khuyến mãi |
| Huỳnh Hoài Thanh | Tài khoản, khách hàng, nhân viên, giỏ dịch vụ, báo cáo thống kê, theo dõi hành vi khách |
| Chu Anh Khôi | Loại dịch vụ, dịch vụ, đánh giá, yêu cầu hỗ trợ |
