# Chuẩn giao diện KKKT

Mọi màn phải theo đúng các quy tắc dưới đây để cả web nhìn như một sản phẩm. Bản thiết kế trên canvas chỉ là bản nháp; chỗ nào thiết kế giữa các màn khác nhau thì theo file này.

## 1. Khung trang
- **Màn quản lý / nhân viên quầy** (nằm trong `AdminLayout`): bọc nội dung bằng `<div className="page">`. Đầu trang luôn là `<PageHeader title="…" sub="…">nút chính</PageHeader>`.
- **Màn khách** (nằm trong `CustomerLayout`): cũng mở đầu bằng `<PageHeader>` (trừ Trang chủ có khối giới thiệu lớn). Không tự vẽ header hay thanh tab riêng.
- **Không có khung "điện thoại" riêng**: trang nhân viên hay mở bằng điện thoại (Kiểm đồ hôm nay, Kiểm đồ đơn, Shipper) vẫn nằm trong `AdminLayout` như mọi trang khác. Trên màn ≤860px menu trái gập thành nút ☰; nội dung tự co về 1 cột, nút chính cao ≥44px.
- Khoảng cách giữa các khối: `gap: 16px`. Thẻ nội dung: class `card` (+ `card-pad` khi có chữ bên trong).

## 2. Thành phần dùng chung (`src/components/common/ui.jsx`)
| Việc | Dùng | Không dùng |
|---|---|---|
| Tiêu đề trang | `PageHeader` | `<h1 style=…>`, class đầu trang tự đặt |
| Tab lọc có số đếm | `Tabs` (`items=[{key,label,count}]`) | nút tab tự vẽ |
| Ô tìm kiếm | `SearchBox` | input tìm tự vẽ |
| Thêm / sửa dữ liệu | `Modal` có nút Hủy + Lưu ở `footer` | form mở bên cạnh / ngay dưới dòng |
| Hỏi lại trước khi xóa, khóa, đổi trạng thái lớn | `window.confirm('…?')` | hộp xác nhận tự vẽ |
| Đang tải / rỗng / lỗi | `Loading`, `Empty`, `ErrorBox` | chữ "Đang tải…" tự viết |
| Thông báo xong việc | `const [toast, showToast] = useToast()` rồi đặt `{toast}` cuối trang | toast tự làm bằng state |
| Trạng thái đơn | `StatusChip` | nhãn tự ghép |
| Icon | `Icon` | emoji, svg dán thẳng |

## 3. Nút
- Nút chính của trang (Thêm…, Tạo đơn…) nằm trong `PageHeader`, bên phải, class `btn btn-primary`, có icon `plus` khi là thêm mới.
- Nút trong bảng / thẻ: `btn btn-sm`. Nút nguy hiểm: `btn btn-sm btn-danger`.
- Thứ tự trong hộp thoại: **Hủy** (btn) rồi **Lưu** (btn btn-primary), canh phải.

## 4. Chữ (viết thống nhất)
- Dấu: **Hủy, Xóa, Khóa, Mở khóa** (dấu ở chữ cái cuối, không viết "Huỷ, Xoá, Khoá").
- Nút: Thêm …, Sửa, Lưu, Hủy, Xóa, Đóng. Không viết "Lưu thay đổi", "Thêm mới".
- "SĐT" trong bảng và nhãn ngắn; "Số điện thoại" trong ô nhập của form.
- Trạng thái bật/tắt: **Đang dùng** / **Tạm ngưng** (dịch vụ, khuyến mãi, thanh toán, khu vực, buổi giao). Khách bị khóa: **Đã khóa**.
- Tiền: `vnd(x)` → "120.000 đ". Mã đơn: `orderCode(id)` → "DH-0012". Ngày: `date()` / `dateTime()` → "12/11/2026 09:30".
- Nhãn trạng thái lấy từ `constants/status.js`, không viết tay.

## 5. Màu và cỡ chữ
- Chỉ dùng biến CSS (`var(--accent)`, `var(--muted)`, `var(--st-…)`…), không viết mã màu `#…` trong .jsx.
- Cỡ chữ: tiêu đề trang 24px (do `PageHeader`), tiêu đề khối `section-title` 16px, chữ thường 14–15px, chữ phụ `small` 13px / `xs` 12px.
- Bảng: `<div className="card tbl-wrap"><table className="tbl">…`.

## 6. Code
- Ngắn, dễ đọc: useState/useEffect thường, comment tiếng Việt ngắn ở mỗi khối logic.
- Style inline chỉ cho bố cục riêng của màn (lưới, độ rộng cột). Kiểu lặp lại thì đưa vào class.
