# Chuẩn giao diện KKKT (Ant Design)

Giao diện dựng trên **Ant Design 5** (`antd`). Mọi màn theo đúng các quy tắc dưới đây để cả web nhìn như một sản phẩm. Màn mẫu để xem cách viết: `src/pages/admin/DichVu.jsx`.

## 1. Nguyên tắc
- **Dùng component Ant Design, không tự vẽ** nút, ô nhập, bảng, hộp thoại, tab, nhãn. Không viết thêm CSS cho thứ Ant Design đã có.
- **Màu, phông, bo góc chỉnh một chỗ**: `theme` trong `src/main.jsx` (`ConfigProvider`). Không ghi mã màu `#…` trong .jsx, trừ vài màu nền nhạt đã dùng sẵn (`#EEF4FC` nền xanh nhạt, `#E2E7EE` viền / số đếm).
- **Tiếng Việt**: `ConfigProvider locale={viVN}` đã bật sẵn (lịch, phân trang, bảng trống).
- CSS riêng của màn chỉ để **bố cục** (lưới, chiều cao khung). Đặt tiền tố riêng cho class (`td-`, `gn-`, `kh-`…) vì Vite gộp mọi file CSS lại một chỗ.

## 2. Khung trang
- **Màn quản lý / nhân viên / shipper** (trong `AdminLayout`): bọc bằng `<div className="page">`, đầu trang là `<PageHeader title="…">nút chính</PageHeader>` (trong `components/common/ui.jsx`).
- Màn có dữ liệu tải từ API truyền `onRefresh={load}` (hàm `load` trả về Promise) cho `PageHeader`: nút **Làm mới** tự hiện ở cuối hàng nút, tải lại dữ liệu mà không phải tải lại cả trang.
- **Màn khách** (trong `CustomerLayout`): không có tiêu đề trang; vào thẳng nội dung. Mỗi khối là `Card` có `title`.
- **Không viết câu chữ xám giới thiệu dưới tiêu đề** (trang hay khối). `sub` của `PageHeader` chỉ để số liệu ngắn (ngày, số đơn), hiện cùng hàng tiêu đề.
- **Mỗi con số chỉ hiện một lần trên màn**: tab đã có số đếm thì không thêm ô số liệu / tiêu đề phụ lặp lại.
- **Vừa một màn hình máy tính** (khoảng 1500×720), trừ trang chủ khách. Các khung đặt cạnh nhau **cao bằng nhau, kéo tới đáy màn hình** (dùng hằng `FULL_H` trong `ui.jsx`; bảng trong khung cuộn bằng `TABLE_Y` / `TABLE_Y_TABS`); phần dài (bảng, danh sách) **cuộn bên trong khung**, khung không co theo nội dung.
- Mỗi khung (`Card`) có **tiêu đề** (`title`) và nút thao tác của khung đặt ở **góc phải tiêu đề** (`extra`).
- **Tab lọc nằm ở tiêu đề khung danh sách mà nó lọc** (`<Card title={<Tabs …/>}>`). Riêng tab lọc nhiều khung cùng lúc (Giao nhận, Kiểm đồ hôm nay) thì đặt ở hàng ngay dưới đầu trang. Ô tìm luôn ở đầu trang, bên phải.
- Màn ≤ 991px: menu trái thành ngăn kéo; các khung "kéo tới đáy" tự bỏ chiều cao cố định và xếp dọc (quy tắc chung trong `kkkt.css`, không phải viết riêng từng màn).

## 3. Dùng component nào

| Việc | Dùng |
|---|---|
| Nút | `Button` (`type="primary"` nút chính; mặc định nút phụ; `type="text"` nút nhẹ; `danger` nút nguy hiểm). Nút luôn có viền hoặc nền, **không dùng chữ trơn làm nút** |
| Nút chốt đơn / chốt tiền (tối đa 1 nút mỗi màn) | `Button type="primary" size="large"` + `className="btn-action"` (màu cam) |
| Icon trong nút | `icon={<Icon name="plus" />}` (bộ icon riêng `components/common/Icon.jsx`), **không emoji** |
| Ô nhập, chọn, số, ngày | `Input`, `Input.TextArea`, `Select`, `InputNumber`, `DatePicker`, `Radio.Group`, `Switch`, `Checkbox` |
| Form thêm / sửa | `Modal` + `Form` (`layout="vertical"`, `rules` để báo lỗi dưới ô). Nút cuối hộp: **Hủy** rồi **Lưu** (`okText="Lưu" cancelText="Hủy"`) |
| Bảng | `Table` (`rowKey`, `pagination={false}` + `scroll={{ y }}` để cuộn trong khung, `locale={{ emptyText }}`) |
| Danh sách thẻ / dòng | `List` hoặc `Card` |
| Khung nội dung | `Card` (`title`, `extra`, `size="small"` khi khung phụ) |
| Tab lọc có số đếm | `Tabs` trong `ui.jsx` (Segmented + Badge) |
| Ô tìm | `SearchBox` trong `ui.jsx` |
| Hỏi lại trước khi xóa / khóa / đổi trạng thái lớn | `Popconfirm` đặt ngay trên nút |
| Thông báo xong việc / lỗi | `const { message } = App.useApp(); message.success('Đã lưu')`, hoặc `useToast()` trong `ui.jsx` |
| Đang tải / rỗng / lỗi | `Loading`, `Empty`, `ErrorBox` trong `ui.jsx` (hoặc `loading` / `emptyText` có sẵn của `Table`) |
| Trạng thái đơn / giao / hỗ trợ / thanh toán | `StatusChip` (Tag có icon + chữ, màu theo `constants/status.js`) |
| Nhãn khác | `Tag` |
| Ô số liệu | `StatCard` trong `ui.jsx` |
| Avatar chữ viết tắt tên | `NameAvatar` trong `ui.jsx` |
| Ô nhập tiền (có dấu chấm, đuôi đ) | `MoneyInput` trong `ui.jsx` |
| In (phiếu biên nhận…) | bọc khung cần in bằng `className="print-stack"`, phần không in thêm `no-print` |
| Thanh tiến trình đơn | `Steps` |
| Ô − số + | `Stepper` trong `ui.jsx` |
| Dòng tổng tiền | `TotalRow` trong `ui.jsx` |
| Màn "đã xong" | `DoneHead` + `NextSteps` trong `ui.jsx` |
| Thông tin dạng nhãn – giá trị | `Descriptions` |
| Ảnh | `Image` (bấm phóng to), chọn ảnh từ máy: `Upload` + `readPhoto` (`utils/image.js`) |
| Bố cục | `Flex`, `Row` / `Col`, `Space` |
| Chữ | `Typography.Text` (`type="secondary"` chữ phụ, `strong`), `Typography.Paragraph ellipsis` cắt dòng |

## 4. Chữ (viết thống nhất)
- Dấu: **Hủy, Xóa, Khóa, Mở khóa**.
- Nút: Thêm …, Sửa, Lưu, Hủy, Xóa, Đóng. Không viết "Lưu thay đổi", "Thêm mới".
- "SĐT" trong bảng và nhãn ngắn; "Số điện thoại" trong ô nhập của form.
- Bật/tắt: **Đang dùng** / **Tạm ngưng**. Khách bị khóa: **Đã khóa**.
- Tiền `vnd(x)` → "120.000 đ"; mã đơn `orderCode(id)` → "DH-0012" (class `mono`); ngày `date()` / `dateTime()`; đơn vị `unit(u)` → kg / món (`utils/format.js`).
- Nhãn trạng thái lấy từ `constants/status.js`, không viết tay.

## 5. Nghiệp vụ hiện trên giao diện
- Trạng thái đơn đi từng bước: không có ô chọn trạng thái tự do. Chi tiết đơn có thanh `Steps` + dòng "Tiếp theo" và một nút sang bước kế.
- Thu tiền khi khách nhận lại đồ (R9). Không có nút nào chuyển thẳng sang Hoàn tất khi chưa thu tiền.

## 6. Code
- Ngắn, dễ đọc: useState/useEffect thường, comment tiếng Việt ngắn ở mỗi khối logic.
- Cột bảng khai báo thành mảng `columns` ngay trong màn; hộp thêm / sửa tách thành component con trong cùng file (xem `ServiceModal` ở `DichVu.jsx`).
- Không dò dữ liệu bằng tên viết cứng mà không kiểm tra: không tìm thấy thì ẩn nút đi.
