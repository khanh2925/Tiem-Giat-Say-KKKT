# Chuẩn thiết kế & Giao diện KKKT (Design System & Guidelines)

Phần mềm Quản lý Tiệm Giặt Sấy KKKT tuân thủ nghiêm ngặt 6 nguyên tắc thiết kế thị giác, khả năng tiếp cận (Accessibility WCAG AA) và đặc thù vận hành thực tế tại tiệm giặt.

---

## 1. Nguyên tắc màu sắc & Quy tắc 60 – 30 – 10
* **60% Màu trung tính (Neutral):**
  - Trắng sạch (`--surface`, `--card`: `#FFFFFF`), xám nhạt tinh tươm (`--paper`: `#F8FAFC`, `--paper-2`: `#F1F5F9`). Gợi cảm giác tinh sạch, vệ sinh, không mỏi mắt khi làm việc ca dài.
  - Viền ngăn cách mảnh 1px (`--rule`: `#E2E8F0`, `--rule-2`: `#CBD5E1`).
* **30% Màu thương hiệu chủ đạo (Primary):**
  - Xanh dương pastel, Cyan & Xanh ngọc Teal (`--brand`: `#0284C7`, `--brand-deep`: `#0369A1`, `--brand-soft`: `#E0F2FE`, `--brand-teal`: `#0D9488`). Tượng trưng cho nước, sự thanh mát, sạch khuẩn và niềm tin.
  - Dùng cho: Header dải ngang, thẻ active, thanh tab điều hướng, biểu tượng chính, link.
* **10% Màu điểm nhấn (Action CTA):**
  - Cam tươi sáng / Vàng hổ phách (`--action-cta`: `#EA580C`, `--grad-cta`: `linear-gradient(135deg, #F97316 0%, #EA580C 100%)`).
  - Dành riêng cho các nút kêu gọi hành động sống còn: **"Tạo đơn giặt mới"**, **"Xác nhận thanh toán"**, **"Đặt lịch lấy đồ"** (`.btn-action`, `.btn-cta`).
* **Chuẩn độ tương phản WCAG 2.1 (AA):**
  - Mọi văn bản hiển thị trên nền phải đạt độ tương phản tối thiểu **4.5:1** (chữ tiêu đề `#0F172A` đạt 15.8:1, chữ thường `#334155` đạt 9.6:1, chữ phụ `#475569` đạt 5.7:1).
* **Không dùng màu sắc làm tín hiệu duy nhất:**
  - Mọi thẻ trạng thái (`StatusChip`) **bắt buộc phải có cả Text Label và Icon đi kèm** (ví dụ: Chờ tiếp nhận có icon đồng hồ, Đang giặt có icon máy giặt, Hoàn tất có icon tích xanh) để tránh nhầm lẫn cho người mù màu hoặc khi nhìn lướt nhanh trong ca làm việc.

---

## 2. Phân cấp thông tin & Thứ bậc thị giác (Visual Hierarchy)
* **Quy mô và Tỷ lệ (Scale & Proportion):**
  - Các thông số sống còn của tiệm (Doanh thu ngày, Số lượng đơn giặt, Khách hàng) dùng `StatCard` với font số lớn **30–32px Bold**, đậm nét và nhãn micro-uppercase rõ ràng.
* **Điểm nhấn hành động (Emphasis):**
  - Mỗi màn hình chỉ có **duy nhất một hành động chính (Primary CTA)** được tô khối nổi bật (`.btn-action` hoặc `.btn-primary`).
  - Các tác vụ phụ (In biên nhận, xem chi tiết, lọc, xóa tìm kiếm) dùng dạng nút phụ (`.btn-secondary`), nút viền hoặc nút nhẹ (`.btn-quiet`).
* **Cấu trúc kiểu chữ (Typographic Hierarchy):**
  - Phông chữ Sans-serif hiện đại: **Be Vietnam Pro / Inter**, số dạng lining tabular nums.
  - Tiêu đề trang: **24px Bold** (qua `PageHeader`).
  - Tiêu đề khối / Section: **16–18px SemiBold** (`.section-title`).
  - Nội dung chính: **14–15px Regular/Medium**.
  - Chữ phụ / Ghi chú: **12–13px** (`.small`, `.xs`).

---

## 3. Tổ chức bố cục với Lưới (Grids) & Vùng chứa (Containment)
* **Hệ thống bố cục:**
  - Desktop: Dashboard bố cục 12 cột hoặc 2 cột chính-phụ (vd: Quầy tạo đơn chia `minmax(0, 1fr) 450px`, Danh sách đơn chia 6 cột Kanban hoặc bảng dữ liệu).
  - Mobile/Tablet: Tự động co về 1 cột, ngăn kéo trượt thông minh.
* **Đóng gói vùng chứa (Card Layout):**
  - Mọi thực thể (Đơn hàng, Dịch vụ, Khách hàng, Báo cáo) được gom trong `.card` với viền mảnh 1px (`#E2E8F0`) và đổ bóng đa tầng `--shadow-sm`.
  - Phân cách bằng divider rõ ràng, tránh đọc nhầm dòng giữa các khách hàng.

---

## 4. Khoảng trắng & Tâm lý học Gestalt
* **Nhịp thở (White Space):**
  - Khoảng cách giữa các khối `gap: 16–20px`. Thẻ có chữ luôn có `.card-pad` (padding `18px 22px`).
* **Nguyên lý gần gũi (Proximity):**
  - Các nút thao tác liên quan trực tiếp đến nhau (Tăng/giảm số lượng, chọn đơn vị) đặt sát nhau. Nút nguy hiểm (Hủy đơn, Xóa) tách biệt sang góc riêng với màu `.btn-danger`.
* **Nguyên lý vùng chung (Common Region):**
  - Gom toàn bộ thông tin khách hàng vào vùng viền riêng (`.td-customer-section` hoặc `.common-region`).

---

## 5. Khả năng tương tác & Trải nghiệm thực tế tại tiệm
* **Vùng chạm chuẩn công thái học (Touch Target Size):**
  - Kích thước mọi nút bấm (`.btn`), ô tìm kiếm (`.search`), ô nhập liệu (`.in`) tối thiểu đạt **44 x 44 px** (đạt chuẩn AA).
  - Khoảng cách giữa hai nút tối thiểu 8–12px chống bấm nhầm khi tay dính nước / xà phòng.
* **Tối ưu hóa trường nhập liệu & Quick-select:**
  - Trang bị các **chip chọn nhanh (Quick-select chips)**: Gói giặt thường 7kg, 10kg, giặt chăn mền, giặt hấp vest, nút cộng nhanh `+1kg`, `+3kg`, `+5kg` để thao tác 1 chạm.
  - Trường nhập số (cân nặng, điện thoại) có thuộc tính `inputMode="decimal"` / `inputMode="tel"`.
* **Điều hướng trực quan:**
  - Màn hình khách và điện thoại trang bị thanh điều hướng dưới đáy (Bottom Navigation) chuẩn touch target 52px có đầy đủ Icon + Nhãn chữ.

---

## 6. Thành phần linh kiện dùng chung (`src/components/common/ui.jsx`)

| Việc | Dùng | Không dùng |
|---|---|---|
| Tiêu đề trang | `PageHeader` | `<h1 style=…>`, class đầu trang tự đặt |
| Nút hành động chính (Tạo đơn, Thanh toán) | `.btn-action` / `.btn-cta` | Nút tự viết inline style màu cam |
| Nút phụ / thao tác phụ | `.btn-secondary`, `.btn-quiet` | Trộn nhiều nút primary cùng màu |
| Tab lọc có số đếm | `Tabs` (`items=[{key,label,count}]`) | Nút tab tự vẽ |
| Ô tìm kiếm | `SearchBox` | Input tìm tự vẽ |
| Chip chọn nhanh | `QuickSelectChips`, `.chip-quick` | Bắt người dùng gõ phím liên tục |
| Thẻ thông số KPI | `StatCard` | Ô số liệu tự canh lề lệch chuẩn |
| Thêm / sửa dữ liệu | `Modal` có nút Hủy + Lưu ở `footer` | Form mở xộc xệch |
| Trạng thái đơn | `StatusChip` (luôn có Icon + Text) | Nhãn chỉ có màu mà không có icon |
| Biểu tượng SVG nét | `Icon` | Emoji, svg dán thẳng không đồng bộ |
| Đang tải / rỗng / lỗi | `Loading`, `Empty`, `ErrorBox` | Chữ "Đang tải…" tự viết |
| Thông báo nổi | `useToast` | Alert native của trình duyệt |
