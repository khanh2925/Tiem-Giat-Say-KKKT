# Hướng dẫn viết đặc tả use case + vẽ sơ đồ (báo cáo Nhóm 15)

Mỗi use case gồm 3 thứ, đặt đúng thư mục:

| Thứ | File | Ghi chú |
|---|---|---|
| Bảng đặc tả | `documents/uml/dac_ta/UCxxx.json` | dữ liệu để dựng bảng Word, khuôn bên dưới |
| Sơ đồ activity | `documents/uml/activity_drawio/ve_<ten_nguoi>.py` → `act_<slug>.drawio` + `act_<slug>.png` | một file `ve_<ten_nguoi>.py` chứa mọi `build(...)` của người đó |
| Sơ đồ sequence | `documents/uml/sequence_vp/seq_<slug>.puml` → `seq_<slug>.png` | `!include _header.puml` |

## 1. Bảng đặc tả: `UCxxx.json`

```json
{
  "code": "UC006",
  "name": "Đặt hàng",
  "owner": "Khánh",
  "moTa": "Cho phép khách hàng ...",
  "actorChinh": "Khách hàng",
  "actorPhu": "Không",
  "tienDieuKien": "Khách hàng đã đăng nhập ...",
  "hauDieuKien": "Đơn được lưu ở trạng thái ...",
  "cotActor": "Khách hàng",
  "luongChinh": [
    {"ben": "A", "text": "1. Khách hàng chọn chức năng “Đặt lịch lấy đồ”."},
    {"ben": "S", "text": "2. Hệ thống hiển thị ..."}
  ],
  "luongThayThe": [
    {"ben": "S", "text": "4.1. Hệ thống báo “...”; khách hàng sửa rồi quay lại bước 3."}
  ],
  "activity": "act_dat_hang",
  "sequence": "seq_dat_hang"
}
```

- `ben`: `"A"` = cột actor (trái), `"S"` = cột Hệ thống (phải). Bước actor và bước hệ thống xen kẽ đúng thứ tự xảy ra.
- `cotActor`: tiêu đề cột trái (tên actor chính, vd "Nhân viên", "Khách hàng", "Quản lý", "Nhân viên giao nhận").
- Văn phong theo đúng mẫu `_mau_UC001_UC004.txt`: câu ngắn, bắt đầu bằng chủ ngữ ("Nhân viên chọn…", "Hệ thống kiểm tra…"), số bước "1." "2."…, luồng thay thế đánh "4.1." "4.2."… theo bước gốc. Tên nút, tên màn, câu báo lỗi để trong ngoặc kép “…” và **chép đúng chữ đang có trong code** (frontend `.jsx`, backend `IllegalArgumentException(...)`).
- Hậu điều kiện ghi rõ trạng thái đơn / bản ghi sau khi xong (tên tiếng Việt kèm enum trong ngoặc khi cần) và việc ghi nhật ký nếu có.
- Không dùng gạch đầu dòng trong ô; mỗi ô là một câu hoặc vài câu.
- 6–14 bước luồng chính là vừa; luồng thay thế gồm các lỗi kiểm tra, trường hợp rẽ nhánh thật có trong code.

## 2. Sơ đồ activity (draw.io, 2 làn "Người dùng | Hệ thống")

Dùng thư viện `activity_kit.py` (cùng thư mục). Xem mẫu đầy đủ trong `ve_activity.py` (4 UC cũ). File của mỗi người:

```python
# ve_khanh.py
from activity_kit import *
build('act_dat_hang', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Khách hàng chọn "Đặt lịch lấy đồ"'),
    ('s1', 'S', 0, 2, 'Hệ thống hiển thị giỏ, buổi, địa chỉ'),
    ('d1', 'S', 0, 3, 'D'),                    # hình thoi quyết định
    ('s2', 'S', 1, 3, 'Báo lỗi ...'),           # cột phụ bên phải (nhánh lỗi)
    ...
    ('en', 'U', 0, 9, 'END'),
], [('st','u1'), ('u1','s1'), ('s1','d1'), ('d1','s3','Hợp lệ', D), ('d1','s2','Không hợp lệ', R), ('s2','u1','', {'loop': 1080}), ...])
```

- Nút: `(id, làn 'U'|'S', cột 0 chính / 1 phụ, hàng, chữ)`; chữ đặc biệt `START`, `END`, `D` (quyết định).
- Cạnh: `(nguồn, đích, nhãn, kiểu)`; kiểu có sẵn `R` (ra phải), `D` (ra dưới), `BR`, `BL`, `BT`, `{'loop': 1080}` (vòng ngược lên ở mép phải).
- Bước khớp với bảng đặc tả (chữ ngắn hơn, ≤ ~60 ký tự). Nhánh lỗi đặt ô cột phụ bên phải rồi vòng lên bước nhập.
- Không chữ "Powered by", không tiêu đề trong hình.
- Render: `cd documents/uml/activity_drawio && python3 ve_<ten>.py && /Applications/draw.io.app/Contents/MacOS/draw.io -x -f png -s 2 -o act_<slug>.png act_<slug>.drawio`
- **Mở ảnh PNG ra xem** (Read): không chồng chữ, mũi tên không cắt ngang ô, nhãn nhánh đọc được. Sai thì chỉnh hàng/cột rồi render lại.

## 3. Sơ đồ sequence (PlantUML)

- Mẫu: `sequence_vp/seq_quan_ly_dich_vu.puml`, `seq_tao_don_tai_quay.puml`, `seq_lay_giao_hang.puml`, `seq_phan_cong_giao_nhan.puml`.
- Đầu file: `@startuml seq_<slug>` rồi `!include _header.puml`. Không `title`.
- Người tham gia: `actor` (vai) → `boundary "<Ten>_GUI"` → `control "<Ten>Controller"` → `control "<Ten>Service"` → `entity "<Ten>Repository"` → `database "MariaDB"`. **Tên lớp, tên hàm, đường dẫn API chép đúng code** (`Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/...`).
- Chỉ giữ chuỗi GUI → Controller → Service → Repository → MariaDB (controller gọi thẳng repository thì bỏ Service, đúng như code). Việc phụ (ghi nhật ký MongoDB, gửi sự kiện) gộp thành **một mũi tên tự gọi** ở Service, chữ ngắn.
- Chia đoạn `== 1. ... ==`, đánh số `1`, `1.1`, `1.1.1`…; lỗi kiểm tra dùng `alt ... else ... end`.
- Render: `cd documents/uml/sequence_vp && plantuml -tpng seq_<slug>.puml` rồi **mở PNG ra xem**.

## 4. Nguồn đúng sự thật

- Code hiện tại trong repo (nhánh `ui-antd`): backend `Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/` (controllers, services, entities, security/SecurityConfig), frontend `Front-End/src/pages/` (customer, staff, admin), `Front-End/src/App.jsx`, `layouts/AdminLayout.jsx`.
- Quy tắc nghiệp vụ R1–R17: `documents/requirements/NghiepVu_ChucNang.md`.
- Trạng thái đơn hiển thị: `Front-End/src/constants/status.js` (PENDING_PAYMENT = "Đã nhận – chờ kiểm").
- KHÔNG mô tả phần đặt đơn qua chatbot (DatDonTools, DonNhap) — chưa đưa vào sản phẩm.

## 5. Không được làm

- Không sửa code nguồn, không sửa `ve_activity.py`, `_header.puml`, file mẫu, không đụng file `.docx`, không commit git.
- Không ghi mật khẩu, key, IP máy chủ vào bất kỳ file nào.
