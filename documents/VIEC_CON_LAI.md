# Việc còn lại (cập nhật 14/11/2026)

Kết quả kiểm thử toàn bộ 5 actor ngày 14/11 trên nhánh `frontend-react`. Mọi màn đều mở được, luồng chính chạy hết; các lỗi nghiệp vụ tìm thấy đã sửa (xem cuối file). Dưới đây là phần **còn thiếu so với đặc tả** (`documents/requirements/NghiepVu_ChucNang.md`), chia theo người phụ trách trong README.

Cách làm: tạo nhánh từ `frontend-react` → làm → tự test theo cột "Xong khi" → Pull Request vào `frontend-react`. Giao diện theo `Front-End/CHUAN_GIAO_DIEN.md`.

## Khánh — Đặt hàng, Tạo đơn tại quầy, Quản lý đơn hàng

| # | Việc | Chỗ sửa | Xong khi |
|---|---|---|---|
| K1 | Đặt hàng chọn **cách nhận lại** (tại quầy / giao tận nhà) và **ngày + buổi giao**; buổi giao cách buổi lấy ≥ 2 buổi (C4) | `Order` thêm ngày/buổi lấy, ngày/buổi giao; `OrderRequest`; `DatLich.jsx` | Đặt đơn lấy sáng thì buổi giao sớm nhất là tối cùng ngày; dữ liệu lưu trong đơn, không nằm trong ghi chú |
| K2 | **Phí ship theo số chiều tận nhà** (0, 1 hoặc 2 lượt) (C3) | `OrderService.buildOrder`, `DatLich.jsx`, màn Giao nhận | Lấy tận nhà + giao tận nhà = 2 × phí phường |
| K3 | Tạo đơn tại quầy có lựa chọn **giao tận nhà** (địa chỉ + phường) | `TaoDon.jsx` (đang gửi cứng `isPickup:false`) | Đơn tạo ở quầy có thể giao về nhà, hiện ở "Chưa phân công" của màn Giao nhận |
| K4 | Khách mới tại quầy được **tạo hồ sơ** theo SĐT (chưa có mật khẩu) (C2). SĐT đã có tài khoản thì đơn tự gắn vào tài khoản đó (đã làm) | `OrderService.buildOrder`, `User.password` cho phép null | Khách lẻ ở quầy rồi đăng ký bằng SĐT đó thấy đơn cũ |
| K5 | Theo dõi đơn hiện **ngày đặt** và **lịch sử giao nhận** của đơn | `KhachChung.jsx` (OrderSummary), API lịch sử theo đơn | Khách thấy các lượt lấy/giao, lần hụt, ngày giờ |
| K6 | Thêm cột **`createdAt`** cho Order (ngày đặt). Báo cáo đang tạm lấy mốc ngày nhận → ngày thu → ngày trả, đơn chưa có mốc nào bị tính vào hôm nay | `Order`, `OrderService` (set lúc tạo), `ReportService` | Báo cáo lọc đơn theo ngày đặt |

## Kha — Giao nhận, Lấy hàng, Giao hàng, Khuyến mãi

| # | Việc | Chỗ sửa | Xong khi |
|---|---|---|---|
| A1 | **Nhân viên quầy phân công shipper** được (hiện màn Giao nhận chỉ ở `/admin`) | `App.jsx` (route `giao-nhan` cho STAFF), menu `AdminLayout.jsx` | Đăng nhập `quay@kkkt.vn` thấy mục Giao nhận |
| A2 | **Đổi shipper / hẹn lại buổi giao** cho lượt đang mở | `DeliveryAssignmentService`, `GiaoNhan.jsx` | Đổi được ship, đổi được buổi, ghi lại lịch sử |
| A3 | **Tra cứu lịch sử giao hàng** cho khách và nhân viên; API `/history` lọc theo đơn / khách / ship | `DeliveryAssignmentController`, `TraCuu.jsx`, màn khách | Khách chỉ thấy lượt của đơn mình |
| A4 | Màn shipper: nút **Chỉ đường** (mở Google Maps theo địa chỉ), **ảnh xác nhận** lấy/giao, cho biết đơn **đã thu tiền chưa** | `Shipper.jsx` | Shipper mở bản đồ 1 chạm; giao xong có ảnh |
| A5 | **Khuyến mãi công khai** cho khách vãng lai (trang chủ hoặc khung riêng) | `TrangChu.jsx` | Chưa đăng nhập vẫn thấy khuyến mãi đang chạy và điều kiện |
| A6 | Cài đặt **số buổi tối thiểu** giữa lấy và giao (UC22) | bảng cấu hình mới hoặc `DeliverySession` | Quản lý đổi số buổi, màn Đặt lịch theo đó |

## Thanh — Tài khoản, Khách hàng, Nhân viên, Giỏ, Báo cáo

| # | Việc | Chỗ sửa | Xong khi |
|---|---|---|---|
| T1 | **Sổ địa chỉ**: sửa địa chỉ, chọn địa chỉ có sẵn làm mặc định, xóa địa chỉ mặc định thì tự chọn cái khác | API địa chỉ (PUT, đặt mặc định), `TaiKhoan.jsx` | Sửa và đổi mặc định được ngay trên màn Tài khoản |
| T2 | **Đổi mật khẩu hỏi mật khẩu cũ**: backend đã kiểm khi có gửi trường `oldPassword`, màn chưa có ô; **sửa email** | `TaiKhoan.jsx` thêm ô mật khẩu cũ (gửi `oldPassword`), ô email | Sai mật khẩu cũ thì báo lỗi |
| T3 | Giỏ cho **nhập số kg lẻ** (vd 2,5 kg) | `GioHang.jsx`, `CartService` | Gõ 2,5 được, tổng tính đúng |
| T4 | Báo cáo **doanh thu theo ngày / tuần / tháng** (biểu đồ) | `ReportService`, `BaoCao.jsx` | Chọn khoảng thời gian thấy cột doanh thu từng ngày |
| T5 | Lọc nhân viên theo **trạng thái làm việc** (UC26) | `NhanVien.jsx` | Lọc được Đang làm / Đã nghỉ |

## Khôi — Dịch vụ, Đánh giá, Hỗ trợ

Khôi chưa push code nào; các phần này hiện do Khánh viết và đang chạy. Còn thiếu:

| # | Việc | Chỗ sửa | Xong khi |
|---|---|---|---|
| H1 | **Trang đánh giá công khai**: xem mọi đánh giá, lọc theo số sao / dịch vụ (hiện chỉ xem được trong hộp chi tiết từng dịch vụ) | màn khách mới, `ReviewController` | Khách vãng lai xem được, lọc 5 sao |
| H2 | Thẻ dịch vụ ở trang chủ hiện **số sao trung bình** | `TrangChu.jsx`, API tổng hợp sao theo dịch vụ | Thẻ có "★ 4,8 (12)" |
| H3 | Tìm dịch vụ theo nghĩa **không trả dịch vụ đã tạm ngưng** sau lúc khởi động | `ai/search` (nạp lại vector khi sửa dịch vụ) | Tạm ngưng xong tìm không ra nữa |
| H4 | Dịch vụ: kiểm **tên trùng**, đơn vị chỉ `KG` / `ITEM`, giá > 0 ở backend | `ServiceService` / controller dịch vụ | Thêm dịch vụ trùng tên bị báo lỗi |

## Cả nhóm — Bảo mật (chốt có làm cho đồ án không)

- API chưa cần đăng nhập: không đăng nhập vẫn gọi được `/api/orders`, `/api/users`… Ai biết id là sửa được hồ sơ người khác. Hướng làm: Spring Security + JWT, mỗi API kiểm vai trò.
- Mật khẩu đang lưu chữ thường → mã hóa BCrypt.
- Khách bị khóa vẫn gọi API đặt đơn được (giao diện thì chặn).

## Đã sửa trong đợt kiểm thử 14/11

- Đơn đi **từng bước**, backend chặn nhảy bước / đi lùi / mở lại đơn đã hủy (C8). Chưa thu tiền thì không hoàn tất; đã thu thì không hủy. Hủy đơn thì đóng các chuyến shipper còn mở.
- **Thu tiền khi khách nhận đồ** (R9, C1): chỉ thu khi đơn Chờ trả / Đang giao / Đã giao; thu xong đơn tự hoàn tất.
- Khuyến mãi trừ thật vào đơn, phải còn bật và còn hạn (C7, Thanh làm), backend chặn mức giảm ngoài 1–100%.
- Đơn tại quầy kiểm SĐT 10 số; SĐT đã có tài khoản thì đơn gắn vào tài khoản đó. Đơn lấy tận nhà phải có địa chỉ + phường.
- Giao hụt lần 1 không còn bị tính thành lần 2; hụt 2 lần thì không phân công giao lại được (R11). API shipper kiểm loại lượt và trạng thái; tạo lượt kiểm shipper, buổi, đơn, không cho lượt trùng.
- Đăng ký bằng SĐT đã có đơn tại quầy thì đơn cũ gắn vào tài khoản mới (R2). SĐT chuẩn hóa trước khi so trùng ("0901 000 002" = "0901000002"); kiểm email, mật khẩu ≥ 6 ký tự.
- Nhân viên "Đã nghỉ" không đăng nhập được; báo cáo không bỏ sót đơn, "dịch vụ dùng nhiều" tính theo số đơn; tên loại dịch vụ / phương thức thanh toán không rỗng, không trùng; xóa bản ghi đang dùng báo lỗi rõ ràng.
- Lỗi trả về câu báo tiếng Việt, không còn lỗi 500 kèm stack trace (`exceptions/GlobalExceptionHandler`).
- Giao diện: Đặt lịch không cho chọn buổi đã qua; bảng điều phối có cột "Đã giao" (chờ thu tiền); bỏ các nút hoàn tất khi chưa thu tiền; bấm thẻ dịch vụ mở chi tiết + đánh giá.
