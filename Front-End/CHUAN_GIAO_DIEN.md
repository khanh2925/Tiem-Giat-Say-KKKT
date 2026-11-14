# Chuẩn giao diện KKKT

Mọi màn phải theo đúng các quy tắc dưới đây để cả web nhìn như một sản phẩm. Bản thiết kế trên canvas chỉ là bản nháp; chỗ nào thiết kế giữa các màn khác nhau thì theo file này.

## 1. Khung trang
- **Màn quản lý / nhân viên quầy / shipper** (nằm trong `AdminLayout`): bọc nội dung bằng `<div className="page">`. Đầu trang luôn là `<PageHeader title="…">nút chính</PageHeader>`. **Không viết câu giới thiệu chữ xám dưới tiêu đề** (kiểu văn bản Word), ở tiêu đề trang lẫn tiêu đề khối: tên trang đã đủ nghĩa. `sub` chỉ dùng cho số liệu ngắn (ngày, số đơn, nhãn trạng thái), hiện cùng hàng với tiêu đề; số đếm của khối thì dùng nhãn (`chip`) cạnh tiêu đề. **Mỗi con số chỉ hiện một lần trên màn**: tab đã có số đếm thì không thêm ô số liệu, dòng phụ tiêu đề hay nhãn lặp lại cùng con số đó; tab đang chọn đã cho biết đang xem gì thì không đặt thêm tiêu đề nhắc lại.
- **Màn khách** (nằm trong `CustomerLayout`): **không** dùng `<PageHeader>` / tiêu đề trang. Menu trên, menu dưới tên khách và thanh tab đáy đã cho biết đang ở đâu; đầu trang vào thẳng nội dung (ô tìm, danh sách có tab, thẻ). Tên khối đặt trong thẻ (`section-title`). Ngoại lệ duy nhất: màn kết quả như "Đã đặt lịch DH-xxxx".
- Trên máy tính (cao ~720px), mỗi màn khách trừ Trang chủ phải **vừa 1 màn, không cuộn**: bỏ chữ giới thiệu thừa, gộp thông tin trùng (vd. món trong giỏ chỉ hiện ở khung tóm tắt), dùng hàng nhãn–giá trị thay ô to. Danh sách + chi tiết (Đơn của tôi, Hỗ trợ, Đánh giá) dùng chung khung `kh-split`: tab ở đầu danh sách, nút thêm mới cùng hàng tab.
- **Không có khung "điện thoại" riêng**: trang nhân viên hay mở bằng điện thoại (Kiểm đồ hôm nay, Kiểm đồ đơn, Shipper) vẫn nằm trong `AdminLayout`. Trên màn ≤860px menu trái gập thành nút ☰; nội dung tự co về 1 cột.
- **Trạng thái đơn đi từng bước**: không có ô chọn trạng thái tự do. Màn Chi tiết đơn có khung tiến trình + dòng "Tiếp theo" và một nút sang bước kế; bước do việc khác tự chuyển (shipper lấy/giao, thu tiền) chỉ hiện hướng dẫn. Thu tiền **khi khách nhận lại đồ** (R9): tại quầy là nút "Thu … và trả đồ" ở bước Chờ trả (thu xong đơn hoàn tất), giao tận nhà thì shipper xác nhận chuyển khoản; shipper giao mà chưa xác nhận thì đơn ở "Đã giao" và nhân viên thu ở khung Tiền. Không có nút nào chuyển thẳng sang Hoàn tất khi chưa thu tiền.
- Bảng nhiều cột trên điện thoại (≤760px) đổi thành thẻ: mỗi dòng 2 tầng (xem `DonHang.css`).
- Khoảng cách giữa các khối `gap: 16–20px`. Thẻ nội dung: class `card` (+ `card-pad` khi có chữ bên trong).

## 2. Màu
- **Nền trung tính** (`--surface`, `--paper`, `--rule`) chiếm phần lớn màn: trắng, xám rất nhạt, viền mảnh 1px.
- **Xanh thương hiệu** (`--brand`, `--brand-deep`, `--brand-soft`, `--grad-brand`): mục đang chọn, tab, link, nút chính (`btn-primary`).
- **Cam** (`--grad-cta`, class `btn-action`): **chỉ** cho bước chốt đơn / chốt tiền — Tạo đơn (nút gửi ở màn Tạo đơn), Xác nhận thanh toán, Đặt lịch lấy đồ. Mỗi màn tối đa **một** nút cam.
- Chữ đạt tương phản ≥ 4.5:1 (WCAG AA). Không dùng màu làm tín hiệu duy nhất: `StatusChip` luôn có icon + chữ.
- Chỉ dùng biến CSS, không viết mã màu `#…` trong .jsx.

## 3. Nút
| Loại | Class | Dùng cho |
|---|---|---|
| Nút chính của trang | `btn btn-primary` | Thêm…, Lưu, Tạo đơn (ở đầu trang Đơn hàng), In phiếu. Nằm trong `PageHeader`, bên phải, có icon `plus` khi thêm mới |
| Nút chốt đơn / tiền | `btn btn-action` | Xem mục 2 |
| Nút phụ | `btn btn-secondary` hoặc `btn` | Tra cứu đơn, Xem chi tiết, Tìm |
| Nút nhẹ | `btn btn-quiet` | Tạo đơn mới, Đóng, thao tác ít quan trọng |
| Trong bảng / thẻ | `btn btn-sm`, nguy hiểm thêm `btn-danger` | Sửa, Xóa, Tạm ngưng |

- Thứ tự trong hộp thoại: **Hủy** (btn) rồi **Lưu** (btn btn-primary), canh phải.
- Nút, ô tìm, ô nhập cao ≥ 44px; hai nút cạnh nhau cách ≥ 8px.
- Lối tắt "Tạo đơn tại quầy" ở menu trái là nút viền (`side-new`) để không tranh với nút chính của từng trang.

## 4. Thành phần dùng chung (`src/components/common/ui.jsx`)
| Việc | Dùng | Không dùng |
|---|---|---|
| Tiêu đề trang | `PageHeader` | `<h1 style=…>`, class đầu trang tự đặt |
| Tab lọc có số đếm | `Tabs` (`items=[{key,label,count}]`) | nút tab tự vẽ |
| Ô tìm kiếm | `SearchBox` (có nút ✕ xóa nhanh) | input tìm tự vẽ |
| Chọn nhanh | `QuickSelectChips` hoặc `.chip-quick` | bắt gõ phím lặp lại |
| Ô số liệu (Báo cáo) | `StatCard` | ô số liệu tự canh |
| Thêm / sửa dữ liệu | `Modal` có nút Hủy + Lưu ở `footer` | form mở bên cạnh / ngay dưới dòng |
| Hỏi lại trước khi xóa, khóa, đổi trạng thái lớn | `window.confirm('…?')` | hộp xác nhận tự vẽ |
| Đang tải / rỗng / lỗi | `Loading`, `Empty`, `ErrorBox` | chữ "Đang tải…" tự viết |
| Thông báo xong việc | `const [toast, showToast] = useToast()` rồi đặt `{toast}` cuối trang | `alert()`, toast tự làm |
| Trạng thái đơn / giao / hỗ trợ / thanh toán | `StatusChip` (`type="delivery"`…) | nhãn tự ghép |
| Icon | `Icon` | **emoji**, svg dán thẳng |

## 5. Chữ (viết thống nhất)
- Dấu: **Hủy, Xóa, Khóa, Mở khóa** (dấu ở chữ cái cuối, không viết "Huỷ, Xoá, Khoá").
- Nút: Thêm …, Sửa, Lưu, Hủy, Xóa, Đóng. Không viết "Lưu thay đổi", "Thêm mới".
- "SĐT" trong bảng và nhãn ngắn; "Số điện thoại" trong ô nhập của form.
- Trạng thái bật/tắt: **Đang dùng** / **Tạm ngưng** (dịch vụ, khuyến mãi, thanh toán, khu vực, buổi giao). Khách bị khóa: **Đã khóa**.
- Tiền: `vnd(x)` → "120.000 đ". Mã đơn: `orderCode(id)` → "DH-0012" (class `code`, chữ đơn cách — chỉ dùng cho mã, không dùng cho tiền). Ngày: `date()` / `dateTime()` → "12/11/2026 09:30".
- Nhãn trạng thái lấy từ `constants/status.js`, không viết tay.

## 6. Cỡ chữ
- Phông Be Vietnam Pro, số canh đều (tabular).
- Tiêu đề trang 24px (do `PageHeader`), tiêu đề khối `section-title` 16–18px, chữ thường 14–15px, chữ phụ `small` 13px / `xs` 12px.
- Số liệu lớn ở `StatCard` 30px đậm; nhãn ô số liệu viết hoa nhỏ, nằm một dòng.
- Bảng: `<div className="card tbl-wrap"><table className="tbl">…`. Cột chữ dài (tên, đồ gửi) đặt `min-width` để không gãy từng chữ; gộp cột phụ (đơn vị, ngày) vào dòng chữ nhỏ bên dưới thay vì thêm cột.

## 7. Code
- Ngắn, dễ đọc: useState/useEffect thường, comment tiếng Việt ngắn ở mỗi khối logic.
- Style inline chỉ cho bố cục riêng của màn (lưới, độ rộng cột). Kiểu lặp lại thì đưa vào class.
- Không dò dữ liệu bằng tên viết cứng mà không kiểm tra: nếu không tìm thấy thì ẩn nút đi (xem gói chọn nhanh ở `TaoDon.jsx`).
