# Nghiệp vụ và chức năng hệ thống – Website Tiệm giặt sấy KKKT (Nhóm 15)

> Tổng hợp từ: sơ đồ use case đã chốt, tài liệu "Nghiệp vụ theo từng actor" (chốt 04/10/2026), và các quyết định khi dựng Back-End (23/10/2026).
> Tên use case trong file này giữ **đúng tên trên sơ đồ use case**.
> Mục 7 ghi những chỗ tài liệu và code hiện tại **chưa khớp**, cần nhóm chốt.
> Mục 9 ghi **lịch sử thay đổi nghiệp vụ** (ngày, quy tắc / use case bị đổi, chỗ sửa trong code) để truy vết.

## Mục lục

1. [Tổng quan](#1-tổng-quan)
2. [Quy tắc chung của hệ thống](#2-quy-tắc-chung-của-hệ-thống)
3. [Actor và use case](#3-actor-và-use-case)
4. [Nghiệp vụ theo từng actor](#4-nghiệp-vụ-theo-từng-actor)
5. [Chi tiết từng use case](#5-chi-tiết-từng-use-case)
6. [Trạng thái đơn hàng, giao nhận, thanh toán](#6-trạng-thái-đơn-hàng-giao-nhận-thanh-toán)
7. [Chỗ chưa khớp giữa tài liệu và code / cần chốt](#7-chỗ-chưa-khớp-giữa-tài-liệu-và-code--cần-chốt)
8. [Phân công theo use case](#8-phân-công-theo-use-case)
9. [Lịch sử thay đổi nghiệp vụ](#9-lịch-sử-thay-đổi-nghiệp-vụ)

---

## 1. Tổng quan

Website quản lý tiệm giặt sấy có dịch vụ giao nhận tận nhà.

- Tiệm ở **101 Lê Lợi, phường Hạnh Thông** (Gò Vấp). Chỉ giao nhận trong các phường Quản lý khai báo (dữ liệu mẫu: 6 phường quanh tiệm).
- Khách có thể **đặt online** (tự mang đồ tới hoặc nhờ lấy tận nhà) hoặc **tới quầy** gửi đồ.
- Tiệm cân, kiểm đồ, giặt, rồi trả đồ tại quầy hoặc giao tận nhà.
- Khách **trả tiền một lần, khi nhận lại đồ**.

Công nghệ: React + TypeScript (Front-End), Spring Boot REST API + Spring Data JPA (Back-End), MariaDB.

---

## 2. Quy tắc chung của hệ thống

| # | Quy tắc |
|---|---|
| R1 | Ai gửi đồ cũng phải có **tên và số điện thoại**. Khách tới quầy chưa có tài khoản vẫn được tạo **hồ sơ khách hàng**. |
| R2 | **Số điện thoại là duy nhất** (mỗi tài khoản một số). Đơn của khách vãng lai chỉ lưu tên + SĐT trong đơn để tiệm gọi khách và để tra cứu kèm mã đơn; **không tự gắn** vào tài khoản trùng số (chưa xác minh SĐT bằng OTP nên tránh người khác nhận vơ đơn). |
| R3 | Chỉ giao nhận trong các **phường** Quản lý khai báo. Hệ thống làm theo phường, không đo bán kính. Khách ngoài khu vực chỉ chọn được "tự mang tới quầy". |
| R4 | Phí ship **tính theo lượt**: lấy đồ là 1 lượt, giao đồ là 1 lượt. Mặc định đồng giá mọi phường, Quản lý sửa được. Sửa phí thì đơn mới tính giá mới, đơn cũ giữ giá cũ. Khách **bỏ một chiều tận nhà** (tự mang đồ tới thay vì chờ ship lấy, hoặc tự tới quầy lấy thay vì chờ ship giao) thì đơn **trừ phí chiều đó** (thay đổi 14/11, xem mục 9). |
| R5 | Khách chọn **ngày và buổi** (sáng, chiều, tối), không chọn giờ chính xác. Buổi giao phải cách buổi lấy **ít nhất 2 buổi** (Quản lý sửa được con số này); đếm cả buổi đang tắt, vd tắt buổi chiều thì lấy sáng vẫn giao được tối cùng ngày. |
| R6 | Buổi giao khách chọn chỉ là **dự kiến**. Tiệm không kịp thì nhân viên gọi khách hẹn lại và sửa buổi giao. |
| R7 | **Giá lúc đặt là tạm tính.** Giá chính thức có sau khi tiệm cân, kiểm đồ. |
| R8 | Thêm hoặc bỏ dịch vụ khi tiếp nhận đồ **chỉ làm sau khi đã gọi điện xác nhận với khách**. Mỗi lần thay đổi, hệ thống ghi một dòng lịch sử vào ghi chú đơn. |
| R9 | Khách **trả tiền một lần, khi nhận lại đồ**. Tại quầy: tiền mặt hoặc chuyển khoản. Giao tận nhà: chuyển khoản lúc nhận đồ, **ship không nhận tiền mặt**. Không có cổng thanh toán online. Đơn **đang được ship giao** thì quầy không thu (đồ đang ở chỗ ship). |
| R10 | **Phân công ship do người ở tiệm làm bằng tay.** Hệ thống chỉ gom đơn theo phường và gợi ý ship đang giữ ít đơn nhất. |
| R11 | **Giao hụt 2 lần** thì thôi giao, đồ để tại tiệm, khách tự tới quầy lấy. |
| R12 | Đơn lưu **giá dịch vụ tại thời điểm đặt** (đơn giá trong chi tiết đơn). Quản lý đổi giá dịch vụ không làm thay đổi đơn cũ. |
| R13 | Hệ thống ghi lại **ai tạo đơn, ai xử lý, ai thu tiền, ai giao**. Mỗi nhân viên một tài khoản. |
| R14 | Dịch vụ, phường, buổi, phương thức thanh toán đã được dùng thì **chỉ tạm ngưng**, không xoá. |
| R15 | Đồ giặt xong tiệm **giữ tối đa 30 ngày**. Quá hạn, màn nhân viên gắn nhãn đỏ "Quá hạn giữ đồ" để gọi khách tới lấy; hệ thống không tự xử lý đồ. |
| R16 | **Lấy hụt 2 lần** (ship tới nhà không gặp khách) thì tiệm huỷ đơn; đồ vẫn ở nhà khách, chưa thu tiền, khách đặt lại khi tiện. |
| R17 | **Đã bắt đầu giặt thì không huỷ đơn**. Chỉ huỷ khi đơn còn chờ lấy đồ hoặc đang kiểm đồ; từ "Đang giặt" trở đi khách nhận lại đồ và thanh toán. |

---

## 3. Actor và use case

### 3.1 Actor

| Actor (tên trên sơ đồ) | Là ai | Ghi chú |
|---|---|---|
| Khách vãng lai | Người lướt web **chưa đăng nhập** | Xem dịch vụ, khuyến mãi, đánh giá; đăng ký tài khoản. |
| Khách hàng | Người đã có tài khoản | Kế thừa mọi việc của Khách vãng lai, thêm đặt hàng, theo dõi đơn, đánh giá, gửi hỗ trợ. |
| Nhân viên | **Nhân viên cửa hàng**: đứng quầy và xử lý đồ | Không tách quyền đứng quầy và xử lý đồ, vì tiệm thật thường một người làm cả hai. |
| Nhân viên vận chuyển | Ship | Chỉ thấy đơn được phân cho mình. |
| Quản lý | Chủ tiệm | Các mục quản lý, báo cáo, thiết lập giao nhận, tra cứu. **Không làm việc của Nhân viên** (tạo đơn tại quầy, xử lý đơn, phân công ship, trả lời hỗ trợ); chỉ xem danh sách đơn, khách để quản lý. |

Hệ thống có 3 loại tài khoản nội bộ: Quản lý, Nhân viên cửa hàng, Nhân viên vận chuyển. Một người có thể vừa là nhân viên cửa hàng vừa là ship.

### 3.2 Danh sách 31 use case

| Nhóm | Use case | Actor | Quan hệ |
|---|---|---|---|
| Chung | Đăng nhập | Khách hàng, Nhân viên, NV vận chuyển, Quản lý | Được các use case khác «include» |
| | Đăng xuất | Khách hàng, Nhân viên, NV vận chuyển, Quản lý | «include» Đăng nhập |
| | Đăng ký tài khoản | Khách vãng lai | |
| Khách hàng | Quản lý thông tin cá nhân | Khách hàng | «include» Đăng nhập |
| | Quản lý giỏ dịch vụ | Khách hàng | «include» Đăng nhập |
| | Đặt hàng | Khách hàng | «extend» Quản lý giỏ dịch vụ |
| | Tạo yêu cầu hỗ trợ | Khách hàng | «include» Đăng nhập |
| | Đánh giá | Khách hàng | «extend» Tra cứu đơn hàng |
| Nhân viên | Tạo đơn tại quầy | Nhân viên | «include» Đăng nhập |
| | Quản lý đơn hàng | Nhân viên | «include» Đăng nhập |
| | Xử lý yêu cầu hỗ trợ | Nhân viên | «include» Đăng nhập |
| NV vận chuyển | Lấy hàng | NV vận chuyển | «include» Đăng nhập |
| | Giao hàng | NV vận chuyển | «include» Đăng nhập |
| Quản lý | Quản lý loại dịch vụ | Quản lý | «include» Đăng nhập |
| | Quản lý dịch vụ | Quản lý | «include» Đăng nhập |
| | Quản lý nhân viên | Quản lý | «include» Đăng nhập |
| | Quản lý phương thức thanh toán | Quản lý | «include» Đăng nhập |
| | Quản lý đánh giá | Quản lý | «include» Đăng nhập |
| | Báo cáo và thống kê | Quản lý | «include» Đăng nhập |
| | Quản lý chương trình khuyến mãi | Quản lý | «include» Đăng nhập |
| | Quản lý khách hàng | Quản lý | «include» Đăng nhập |
| | Quản lý giao nhận | Quản lý | «include» Đăng nhập |
| Tra cứu | Tra cứu | Khách vãng lai, Khách hàng, Nhân viên, NV vận chuyển | «include» Đăng nhập (trừ phần Khách vãng lai xem công khai) |
| | Tra cứu đơn hàng | Khách hàng, Nhân viên, Quản lý (chỉ xem) | «extend» Tra cứu |
| | Tra cứu khách hàng | Nhân viên | «extend» Tra cứu |
| | Tra cứu nhân viên | Quản lý | «extend» Tra cứu |
| | Tra cứu khuyến mãi | Mọi người | «extend» Tra cứu |
| | Tra cứu dịch vụ | Mọi người | «extend» Tra cứu |
| | Tra cứu lịch sử giao hàng | Khách hàng, Nhân viên, NV vận chuyển | «extend» Tra cứu |
| | Tra cứu đánh giá | Mọi người | «extend» Tra cứu |
| | Tra cứu yêu cầu hỗ trợ | Khách hàng, Nhân viên | «extend» Tra cứu |

---

## 4. Nghiệp vụ theo từng actor

### 4.1 Khách vãng lai

- Xem danh sách dịch vụ, giá, đơn vị tính (kg hoặc cái).
- Xem khuyến mãi đang chạy, xem đánh giá của khách khác.
- Đăng ký tài khoản bằng số điện thoại. Nếu số đó đã có hồ sơ từ quầy thì tài khoản gắn vào hồ sơ cũ.

### 4.2 Khách hàng

**Tài khoản**: sửa thông tin, đổi mật khẩu, lưu nhiều địa chỉ (chọn phường từ danh sách + số nhà, tên đường), chọn địa chỉ mặc định.

**Đặt hàng**

1. Bỏ dịch vụ vào giỏ, nhập số lượng dự kiến.
2. Chọn cách gửi đồ: **tự mang tới quầy** hoặc **lấy tận nhà**.
3. Chọn cách nhận lại: **tại quầy** hoặc **giao tận nhà**.
4. Lấy/giao tận nhà: chọn phường, nhập số nhà và tên đường, chọn ngày và buổi. Buổi giao chỉ chọn được từ buổi cách buổi lấy ít nhất 2 buổi (lấy sáng thì giao sớm nhất tối cùng ngày; lấy chiều thì sớm nhất sáng hôm sau).
5. Chọn phường xong, phí ship tự hiện và cộng vào tổng (mỗi chiều 1 lượt).
6. Xác nhận. Đơn ở trạng thái chờ, giá là **tạm tính**. Chưa trả tiền.

**Theo dõi đơn**: xem trạng thái, giá chính thức sau khi tiệm cân, ảnh tiếp nhận, lịch sử giao nhận.

**Nhận đồ và trả tiền**: tại quầy trả tiền mặt hoặc chuyển khoản; giao tận nhà thì chuyển khoản lúc nhận.

**Sau khi nhận đồ**: đánh giá đơn (1–5 sao + nhận xét), gửi yêu cầu hỗ trợ nếu có vấn đề.

### 4.3 Nhân viên (nhân viên cửa hàng)

**Tạo đơn tại quầy**

1. Nhập số điện thoại khách. Không có thì thêm hồ sơ khách (tên + số điện thoại).
2. Chọn dịch vụ, cân hoặc đếm đồ, nhập số lượng.
3. Chọn cách nhận lại: tại quầy, hoặc giao tận nhà (phường, địa chỉ, ngày, buổi).
4. Lưu đơn, in bill tạm tính đưa khách.

Khách gọi điện nhờ lấy đồ tận nhà: nhân viên tạo đơn giúp bằng chính màn hình này.

**Quản lý đơn hàng** (mọi việc sau khi đơn đã tạo)

- **Tiếp nhận đồ**: phân loại, chụp ảnh, ghi chú tình trạng (rách, ố, phai màu…), cân/đếm lại, thêm hoặc bỏ dịch vụ sau khi gọi khách xác nhận, chốt giá chính thức.
- Đổi trạng thái: đang giặt → đã xong.
- **Phân công ship** cho đơn lấy và đơn giao (xem 4.3.1).
- Khách tới quầy nhận đồ: thu tiền, bấm "đã thu", trả đồ.
- Đồ chưa kịp xong: gọi khách hẹn lại, sửa ngày/buổi giao.
- Huỷ đơn.
- Cuối buổi: đối chiếu các khoản chuyển khoản ship đã xác nhận với tài khoản tiệm.

**4.3.1 Phân công ship**

- Hệ thống không tự phân. Người ở tiệm chọn ngày + buổi, hệ thống hiện các đơn **gom sẵn theo phường**.
- Đơn lấy hiện ngay khi khách đặt. Đơn giao chỉ hiện khi đồ đã xong.
- Tick cả nhóm phường hoặc tick từng đơn, rồi chọn ship. Tách một phường cho hai ship được.
- Cạnh tên ship có số đơn đang giữ; người ít đơn nhất được chọn sẵn.
- Đổi ship được, miễn ship chưa bấm "Bắt đầu chuyến".
- Đơn ship báo không lấy/giao được thì quay về "chưa phân công" để chia lại.

```
PHÂN CÔNG GIAO NHẬN        Ngày: [06/10 ▼]   Buổi: [Chiều ▼]

[x] Hạnh Thông (4 đơn)                       Chưa phân công
    #1021  Giao  Nguyễn An    101 Lê Lợi          2 túi
    #1025  Giao  Trần Bình    45 Nguyễn Văn Bảo   1 túi
    #1030  Lấy   Lê Chi       12 Lê Lai           ---
    #1031  Giao  Phạm Dũng    8 Nguyễn Thái Sơn   3 túi
[ ] An Nhơn (2 đơn)                          Chưa phân công
[ ] Thông Tây Hội (1 đơn)                    Đã giao cho Tuấn

Giao các đơn đã chọn cho: [ Minh (đang giữ 0 đơn) ▼ ]   [ Xác nhận ]
```

**Xử lý yêu cầu hỗ trợ**: nhận yêu cầu, phản hồi, đổi trạng thái.

**Tra cứu**: đơn hàng, khách hàng, lịch sử giao hàng, yêu cầu hỗ trợ.

### 4.4 Nhân viên vận chuyển

- Đăng nhập thấy hai mục **Lấy hàng** và **Giao hàng**, chỉ có đơn được phân cho mình.
- Một chuyến có thể vừa lấy vừa giao. Thứ tự ghé nhà do ship tự quyết.
- Mỗi địa chỉ có nút **Gọi khách** và **Chỉ đường** (mở bản đồ). Hệ thống không tính tuyến.
- Ship không cân, không báo giá, **không nhận tiền mặt**.

```
ĐƠN CỦA TÔI — 06/10, buổi Chiều

GIAO HÀNG (3)
#1021 Nguyễn An   101 Lê Lợi, Hạnh Thông   2 túi   Chưa trả: 95.000đ
      [Gọi] [Chỉ đường] [Đã giao] [Không giao được]
#1025 Trần Bình   45 Nguyễn Văn Bảo        1 túi   Đã thanh toán

LẤY HÀNG (1)
#1030 Lê Chi      12 Lê Lai, Hạnh Thông    Dịch vụ khách chọn: Giặt sấy (theo kg)
      [Gọi] [Chỉ đường] [Đã lấy] [Không lấy được]

[ Bắt đầu chuyến ]
```

### 4.5 Quản lý

- Chỉ làm việc của Quản lý như sơ đồ use case; **không** tạo đơn tại quầy, xử lý đơn, kiểm đồ, thu tiền, phân công ship hay trả lời hỗ trợ (đó là việc của Nhân viên). Backend trả 403 nếu tài khoản quản lý gọi các API đó.
- **Tra cứu**: đơn hàng (chỉ xem, không mở màn xử lý), nhân viên, dịch vụ, khuyến mãi (UC26 Tra cứu nhân viên mở rộng Tra cứu).
- Quản lý danh mục: loại dịch vụ, dịch vụ, phương thức thanh toán, khuyến mãi.
- Quản lý con người: nhân viên (tạo tài khoản, chọn loại), khách hàng.
- Quản lý đánh giá: chỉ ẩn/hiện, không xóa.
- **Quản lý giao nhận**: khu vực (phường), phí ship, buổi giao nhận.
- Báo cáo và thống kê.

```
THIẾT LẬP GIAO NHẬN                                   [+ Thêm phường]
Phường           Phí ship / lượt   Trạng thái
Hạnh Thông       10.000đ           Đang phục vụ   [Sửa]
An Hội Tây       10.000đ           Tạm ngưng      [Sửa]

Buổi    Giờ              Trạng thái
Sáng    08:00 – 11:00    Bật   [Sửa]
Chiều   14:00 – 17:00    Bật   [Sửa]
Tối     18:00 – 20:00    Bật   [Sửa]
```

---

## 5. Chi tiết từng use case

Mỗi use case ghi: **Actor**, **Mục đích**, **Điều kiện trước**, **Luồng chính**, **Luồng phụ / lỗi**, **Quy tắc**, **Dữ liệu** (entity liên quan).

### 5.1 Nhóm chung

#### UC01. Đăng nhập
- **Actor**: Khách hàng, Nhân viên, NV vận chuyển, Quản lý.
- **Mục đích**: vào hệ thống theo đúng vai trò.
- **Luồng chính**: nhập email hoặc số điện thoại + mật khẩu → hệ thống kiểm tra → chuyển tới màn hình theo vai trò (khách: trang chủ; nhân viên: danh sách đơn; ship: Đơn của tôi; quản lý: tổng quan).
- **Lỗi**: sai thông tin → báo "Sai tài khoản hoặc mật khẩu"; tài khoản bị khoá (`active = false`) → không cho vào.
- **Quy tắc**: mật khẩu lưu dạng mã hoá. Phân quyền theo vai trò (Spring Security, tuần 13).
- **Dữ liệu**: User, Role, Customer, Employee.

#### UC02. Đăng xuất
- **Actor**: như Đăng nhập. Kết thúc phiên, quay về trang chủ.

#### UC03. Đăng ký tài khoản
- **Actor**: Khách vãng lai.
- **Luồng chính**: nhập tên, số điện thoại, email, mật khẩu → hệ thống tạo User + Customer → đăng nhập luôn.
- **Luồng phụ**: số điện thoại đã có hồ sơ từ quầy (chưa có mật khẩu) → gắn email/mật khẩu vào hồ sơ đó, khách thấy luôn đơn cũ.
- **Lỗi**: thiếu trường bắt buộc; email hoặc số điện thoại đã có tài khoản.
- **Quy tắc**: R1, R2.

### 5.2 Khách hàng

#### UC04. Quản lý thông tin cá nhân
- **Actor**: Khách hàng.
- **Chức năng**: xem/sửa tên, ngày sinh, email; đổi mật khẩu; thêm, sửa, xoá địa chỉ; chọn địa chỉ mặc định.
- **Quy tắc**: địa chỉ phải chọn phường từ danh sách đang phục vụ (để tính phí ship). Chỉ một địa chỉ mặc định; đặt địa chỉ mới làm mặc định thì địa chỉ cũ bỏ mặc định. Số điện thoại là khoá nhận diện, đổi số phải không trùng người khác.
- **Dữ liệu**: User, Customer, Address, DeliveryArea.

#### UC05. Quản lý giỏ dịch vụ
- **Actor**: Khách hàng.
- **Chức năng**: thêm dịch vụ vào giỏ với số lượng dự kiến, sửa số lượng, bỏ dịch vụ, xem tạm tính.
- **Quy tắc**: mỗi khách một giỏ. Thêm lại dịch vụ đã có thì cộng dồn số lượng. Chỉ thêm được dịch vụ đang hoạt động. Số lượng > 0.
- **Dữ liệu**: Cart, CartDetail, Service.

#### UC06. Đặt hàng («extend» Quản lý giỏ dịch vụ)
- **Actor**: Khách hàng.
- **Điều kiện trước**: đã đăng nhập, giỏ có ít nhất 1 dịch vụ.
- **Luồng chính**: xem lại giỏ → chọn cách gửi đồ và cách nhận lại → (nếu tận nhà) chọn phường, địa chỉ, ngày, buổi → hệ thống tính phí ship và tổng tạm tính → xác nhận → tạo đơn, làm trống giỏ.
- **Lỗi**: dịch vụ đã tạm ngưng; phường không phục vụ; buổi đã tắt; buổi giao cách buổi lấy chưa đủ 2 buổi; số lượng ≤ 0.
- **Quy tắc**: R3, R4, R5, R7. Chưa thanh toán lúc đặt (R9). Đơn tự mang tới quầy thì không có phí ship chiều lấy.
- **Dữ liệu**: Order, OrderDetail, DeliveryArea, DeliverySession, Cart.
- **Kết quả**: đơn trạng thái `PENDING` (chờ tiệm nhận đồ).

#### UC07. Tạo yêu cầu hỗ trợ
- **Actor**: Khách hàng.
- **Luồng chính**: nhập tiêu đề, nội dung, (tuỳ chọn) chọn đơn liên quan → gửi.
- **Quy tắc**: chỉ chọn được đơn của chính mình. Yêu cầu mới ở trạng thái `PENDING`, ghi thời điểm tạo.
- **Dữ liệu**: SupportRequest, Order.

#### UC08. Đánh giá («extend» Tra cứu đơn hàng)
- **Actor**: Khách hàng.
- **Luồng chính**: mở đơn đã hoàn thành trong lịch sử → chọn số sao (1–5), viết nhận xét → gửi.
- **Quy tắc**: chỉ đánh giá đơn **của mình** và đã `COMPLETED`. Mỗi đơn đánh giá một lần.
- **Dữ liệu**: Review, Order.

### 5.3 Nhân viên

#### UC09. Tạo đơn tại quầy
- **Actor**: Nhân viên (Quản lý cũng làm được).
- **Luồng chính**:
  1. Nhập số điện thoại → tìm khách. Không có → thêm hồ sơ (tên + số điện thoại).
  2. Chọn dịch vụ, cân/đếm, nhập số lượng, ghi tình trạng từng món nếu cần.
  3. Chọn cách nhận lại: tại quầy, hoặc giao tận nhà (phường, địa chỉ, ngày, buổi).
  4. Lưu đơn → in bill tạm tính.
- **Luồng phụ**: khách gọi điện nhờ lấy tận nhà → nhân viên tạo đơn giúp, chọn thêm phường/ngày/buổi lấy.
- **Lỗi**: thiếu tên/số điện thoại; không có dịch vụ nào; dịch vụ tạm ngưng; phường không phục vụ; số lượng ≤ 0.
- **Quy tắc**: ghi nhân viên tạo đơn và thời điểm nhận đồ (R13).
- **Dữ liệu**: Order, OrderDetail, Customer, Employee, DeliveryArea.

#### UC10. Quản lý đơn hàng
- **Actor**: Nhân viên (Quản lý cũng làm được).
- **Chức năng con**:

| Chức năng | Mô tả | Quy tắc |
|---|---|---|
| Xem danh sách / chi tiết đơn | Lọc theo trạng thái, ngày | |
| **Tiếp nhận đồ** | Phân loại, cân/đếm lại số lượng thực tế, ghi tình trạng từng dòng | Chỉ khi đơn còn ở bước tiếp nhận, chưa thanh toán |
| Chụp ảnh tiếp nhận | Lưu ảnh kèm ghi chú vấn đề của món đồ | Chụp lúc nào cũng được |
| Thêm / bỏ dịch vụ | Sau khi gọi khách đồng ý | R8. Đơn phải còn ít nhất 1 dịch vụ; tự ghi lịch sử vào ghi chú |
| Chốt giá chính thức | Tổng = Σ(số lượng × đơn giá) + phí ship − khuyến mãi | Tính lại từ đầu mỗi lần sửa |
| Đổi trạng thái | Đang giặt → Đã xong → … (mục 6) | Không cho lùi trạng thái |
| Phân công ship | Xem 4.3.1 | R10 |
| Thu tiền tại quầy | Chọn phương thức, bấm "đã thu", trả đồ | R9, ghi người thu. Đơn hẹn giao tận nhà mà khách tới quầy lấy: thôi giao, trừ phí chiều giao (R4), đóng lượt ship giao còn mở |
| Khách tự mang đồ tới | Đơn hẹn ship lấy nhưng khách mang tới quầy: bấm "Khách tự mang tới" | Trừ phí chiều lấy (R4), đóng lượt ship lấy còn mở |
| Hẹn lại buổi giao | Sửa ngày/buổi giao khi không kịp | R6 |
| Huỷ đơn | Khách không giặt nữa | Không huỷ đơn đã thanh toán. Huỷ thì đóng các lượt ship còn mở |

- **Dữ liệu**: Order, OrderDetail, OrderImage, Payment, DeliveryAssignment.

#### UC11. Xử lý yêu cầu hỗ trợ
- **Actor**: Nhân viên.
- **Luồng chính**: xem danh sách yêu cầu → chọn yêu cầu → nhập phản hồi → đổi trạng thái.
- **Trạng thái**: `PENDING` (mới) → `PROCESSING` (đang xử lý) → `RESOLVED` (đã giải quyết) → `CLOSED` (đóng).
- **Quy tắc**: ghi nhân viên xử lý và thời điểm giải quyết.
- **Dữ liệu**: SupportRequest, Employee.

### 5.4 Nhân viên vận chuyển

#### UC12. Lấy hàng (từ nhà khách về tiệm)
- **Luồng chính**: bấm "Bắt đầu chuyến" → tới nhà khách → nhận đồ, đếm số túi, ghi mã đơn lên túi → bấm "Đã lấy", nhập số túi → mang về tiệm giao cho nhân viên cửa hàng cân.
- **Luồng phụ**: khách muốn đổi dịch vụ → ship ghi chú, về tiệm nhân viên sửa đơn.
- **Lỗi**: khách vắng/không nghe máy → "Không lấy được" + lý do → đơn quay về "chưa phân công". Hụt lần 2 → tiệm huỷ đơn (R16).
- **Quy tắc**: ship không cân, không báo giá, không thu tiền chiều lấy.
- **Dữ liệu**: DeliveryAssignment (loại PICKUP), Order.

#### UC13. Giao hàng (từ tiệm tới nhà khách)
- **Luồng chính**: lấy đủ túi theo danh sách → "Bắt đầu chuyến" (khách thấy đơn "đang giao") → tới nhà, đưa đồ → nếu chưa thanh toán: khách chuyển khoản, ship xem xong bấm "Khách đã chuyển khoản" → chụp ảnh xác nhận (tuỳ chọn) → "Đã giao" → đơn hoàn tất.
- **Lỗi**: khách vắng → "Không giao được" + lý do → đơn quay về tiệm, phân lại. Hụt lần 2 → khách tự tới quầy lấy (R11).
- **Quy tắc**: không nhận tiền mặt (R9).
- **Dữ liệu**: DeliveryAssignment (loại RETURN), DeliveryImage, Payment, Order.

### 5.5 Quản lý

#### UC14. Quản lý loại dịch vụ
- Thêm, sửa, xoá, xem loại dịch vụ (Giặt sấy, Giặt hấp…). Không xoá loại đang có dịch vụ.
- **Dữ liệu**: ServiceCategory.

#### UC15. Quản lý dịch vụ
- Thêm, sửa, tạm ngưng dịch vụ: tên, mô tả, giá, đơn vị (KG hoặc ITEM), loại dịch vụ, trạng thái.
- **Quy tắc**: giá > 0; **tên không trùng** dịch vụ khác (không phân biệt hoa thường); đơn vị chỉ `KG` hoặc `ITEM`. Ảnh chọn từ máy (thu nhỏ còn 480px) hoặc dán link. Đổi giá không ảnh hưởng đơn cũ (R12). Dịch vụ đã dùng chỉ tạm ngưng (R14). Dịch vụ tạm ngưng không hiện cho khách.
- **Dữ liệu**: Service, ServiceCategory.

#### UC16. Quản lý nhân viên
- Tạo tài khoản nhân viên, chọn vai trò (nhân viên cửa hàng / vận chuyển), ngày vào làm, ca, trạng thái làm việc (thử việc, chính thức, nghỉ); sửa; khoá tài khoản.
- **Quy tắc**: email, số điện thoại không trùng. Nhân viên đã nghỉ thì khoá, không xoá (giữ lịch sử đơn).
- **Dữ liệu**: User, Employee, Role, enum WorkStatus, WorkShift.

#### UC17. Quản lý phương thức thanh toán
- Thêm, sửa, tạm ngưng phương thức (Tiền mặt, Chuyển khoản…).
- **Quy tắc**: phương thức tạm ngưng không dùng để thanh toán được. Đã dùng thì chỉ tạm ngưng (R14).
- **Dữ liệu**: PaymentMethod.

#### UC18. Quản lý đánh giá
- Xem tất cả đánh giá, lọc theo số sao; **ẩn** đánh giá vi phạm (spam, ngôn từ không phù hợp), bấm lại thì hiện lại.
- **Không xoá** đánh giá: giữ lịch sử để đối chiếu khi khách khiếu nại, và để khách không đánh giá lại được đơn đã đánh giá. Đánh giá bị ẩn không hiện cho khách khác, không tính vào điểm trung bình; khách viết đánh giá vẫn thấy kèm thông báo đã bị ẩn.
- **Dữ liệu**: Review.

#### UC19. Báo cáo và thống kê
- Doanh thu theo ngày / tuần / tháng (tổng các thanh toán thành công).
- Số đơn theo trạng thái, theo khoảng thời gian.
- Dịch vụ dùng nhiều nhất.
- Số đơn mỗi ship đã lấy / giao theo tuần hoặc tháng.
- **Dữ liệu**: Order, OrderDetail, Payment, DeliveryAssignment.

#### UC20. Quản lý chương trình khuyến mãi
- Thêm, sửa, tạm ngưng khuyến mãi: tên, ngày bắt đầu, ngày kết thúc, điều kiện (số kg tối thiểu), mức giảm, trạng thái.
- **Quy tắc**: ngày kết thúc sau ngày bắt đầu. Chỉ khuyến mãi đang bật và còn hạn mới áp vào đơn. *Cách áp vào tiền đơn chưa chốt (mục 7).*
- **Dữ liệu**: Promotion, Order.

#### UC21. Quản lý khách hàng
- Xem danh sách khách, xem chi tiết (thông tin, địa chỉ, lịch sử đơn), sửa thông tin, khoá/mở tài khoản.
- **Quy tắc**: khách bị khoá không đăng nhập được và **không đặt đơn online được** (kể cả còn phiên đăng nhập cũ).
- **Dữ liệu**: Customer, Address, Order.

#### UC22. Quản lý giao nhận
- **Khu vực phục vụ**: thêm, sửa, tạm ngưng phường; phí ship mỗi lượt.
- **Buổi giao nhận**: sáng, chiều, tối; giờ từng buổi; bật/tắt; số buổi tối thiểu giữa lấy và giao (mặc định 2).
- **Không làm**: giới hạn số đơn mỗi buổi, phí theo km, tự tính tuyến (để vào hướng phát triển).
- **Dữ liệu**: DeliveryArea, DeliverySession.

### 5.6 Tra cứu

#### UC23. Tra cứu
Màn hình tìm kiếm chung. Mỗi actor thấy các mục tra cứu phù hợp quyền của mình. Khách vãng lai chỉ thấy phần công khai (dịch vụ, khuyến mãi, đánh giá).

| UC | Tra cứu | Ai dùng | Tìm theo |
|---|---|---|---|
| UC24 | Tra cứu đơn hàng | Khách hàng (đơn của mình), Nhân viên (mọi đơn) | Mã đơn, số điện thoại, trạng thái, khoảng ngày |
| UC25 | Tra cứu khách hàng | Nhân viên, Quản lý | Tên, số điện thoại |
| UC26 | Tra cứu nhân viên | Quản lý | Tên, vai trò, trạng thái làm việc |
| UC27 | Tra cứu khuyến mãi | Mọi người | Đang chạy hôm nay |
| UC28 | Tra cứu dịch vụ | Mọi người | Tên, loại dịch vụ; khách chỉ thấy dịch vụ đang hoạt động |
| UC29 | Tra cứu lịch sử giao hàng | Khách hàng (đơn của mình), Nhân viên, NV vận chuyển (chuyến của mình) | Mã đơn, ship, ngày |
| UC30 | Tra cứu đánh giá | Mọi người | Số sao, dịch vụ |
| UC31 | Tra cứu yêu cầu hỗ trợ | Khách hàng (của mình), Nhân viên (tất cả) | Trạng thái, ngày |

---

## 6. Trạng thái đơn hàng, giao nhận, thanh toán

### 6.1 Trạng thái đơn hàng (enum `OrderStatus` trong code)

| Trạng thái | Nghĩa | Chuyển từ đâu |
|---|---|---|
| `PENDING` | Khách đã đặt online, tiệm chưa nhận đồ | Đặt hàng |
| `PENDING_PAYMENT` | Tiệm đã nhận đồ, đang tiếp nhận (cân, kiểm, chụp ảnh, chốt giá) | Tạo đơn tại quầy / nhận đồ đơn online |
| `PROCESSING` | Đang giặt | Nhân viên bấm bắt đầu giặt |
| `READY_FOR_PICKUP` | Đã giặt xong, chờ trả (tại quầy) hoặc chờ phân công giao | Nhân viên bấm "đã xong"; giao hụt lần 2 |
| `DELIVERING` | Ship đang đi giao | Ship bấm "Bắt đầu chuyến" |
| `COMPLETED` | Khách đã nhận đồ và đã trả tiền | Trả đồ tại quầy / ship bấm "Đã giao" |
| `FAILED` | Giao không thành công | Ship bấm "Không giao được" |
| `CANCELLED` | Huỷ | Nhân viên huỷ khi chưa thanh toán |

> Tên `PENDING_PAYMENT` đang dễ hiểu nhầm là "chờ trả tiền". Theo nghiệp vụ R9 thì nên hiểu là "đã nhận đồ, chờ chốt giá". Xem mục 7.

### 6.2 Luồng đầy đủ một đơn giao tận nhà

```
Khách đặt online (PENDING)
  → Tiệm phân công ship đi lấy (DeliveryAssignment PICKUP)
  → Ship lấy đồ về tiệm
  → Nhân viên tiếp nhận: cân, chụp ảnh, ghi chú, gọi khách nếu cần thêm/bỏ dịch vụ, chốt giá (PENDING_PAYMENT)
  → Giặt (PROCESSING)
  → Xong (READY_FOR_PICKUP)
  → Phân công ship đi giao (DeliveryAssignment RETURN)
  → Ship bắt đầu chuyến (DELIVERING)
  → Khách chuyển khoản, ship xác nhận (Payment SUCCESS) → Đã giao (COMPLETED)
       └─ Không giao được → FAILED → hẹn lại, phân lại → hụt lần 2 → READY_FOR_PICKUP (khách tự tới lấy)
```

### 6.3 Trạng thái phân công giao nhận (enum `DeliveryStatus`)

`ASSIGNED` (đã phân, ship chưa đi) → `DELIVERING` (đã bắt đầu chuyến, không đổi ship được nữa) → `DELIVERED` hoặc `FAILED`.

### 6.4 Thanh toán (enum `PaymentStatus`)

- Mỗi đơn một lần thanh toán, số tiền **server tự lấy từ tổng tiền đơn**, không cho Front-End gửi lên.
- `SUCCESS` khi nhân viên bấm "đã thu" hoặc ship xác nhận khách đã chuyển khoản.
- Đã thanh toán thì không sửa dịch vụ, không huỷ đơn.

---

## 7. Chỗ chưa khớp giữa tài liệu và code / cần chốt

| # | Vấn đề | Tài liệu 04/10 | Code hiện tại | Đề xuất |
|---|---|---|---|---|
| C1 | **Thời điểm thanh toán** | Trả một lần khi **nhận lại đồ** (R9) | `PaymentService` cho trả ngay sau khi tiếp nhận, trả xong đơn chuyển `PROCESSING` | **Đã sửa 14/11**: chỉ thu khi `READY_FOR_PICKUP`, `DELIVERING`, `SHIPPED`; thu xong → `COMPLETED` |
| C2 | **Khách vãng lai tại quầy** | Không có khách vãng lai, ai cũng có hồ sơ theo số điện thoại (R1, R2) | Đơn tại quầy cho `customer = null`, chỉ lưu tên + số điện thoại trong Order | **Chốt 29/11**: khách có tài khoản thì nhân viên chọn khách ở màn Tạo đơn (tìm SĐT khớp 1 khách thì tự chọn); khách vãng lai chỉ lưu tên + SĐT trong đơn, không tự gắn vào tài khoản (kể cả khi đăng ký sau). Còn: tạo hồ sơ cho khách mới (VIEC_CON_LAI K4) |
| C3 | **Phí ship theo lượt** | Lấy 1 lượt + giao 1 lượt | Đơn chỉ cộng 1 lần `feePerTurn` | **Đã sửa 14/11**: `isPickup` (lấy tận nhà) + `isDelivery` (giao tận nhà) riêng; phí = phí phường × số chiều tận nhà |
| C4 | **Ngày + buổi lấy/giao** | Khách chọn lúc đặt, giao cách lấy ≥ 2 buổi | Order chưa có ngày/buổi; buổi chỉ nằm ở DeliveryAssignment | **Đã sửa 14/11**: Order có `pickupDate`, `pickupSession`, `returnDate`, `returnSession`; backend kiểm buổi giao cách buổi lấy ≥ 2 buổi |
| C5 | **Tên trạng thái `PENDING_PAYMENT`** | — | Dùng cho "đã nhận đồ, đang tiếp nhận" | Cân nhắc đổi tên cho dễ hiểu (vd `RECEIVED`) |
| C6 | **Phân công ship thuộc use case nào** | Nằm trong Quản lý đơn hàng (Nhân viên) | Phân công giao cho Kha cùng Quản lý giao nhận | Giữ người làm là Kha, nhưng ghi rõ trong báo cáo đây là chức năng của Quản lý đơn hàng. **Đã sửa 14/11**: nhân viên quầy có mục Giao nhận (chỉ phân công; khu vực, buổi vẫn của Quản lý). **16/11**: chỉ nhân viên quầy phân công, quản lý không phân công nữa |
| C7 | **Khuyến mãi áp vào đơn** | Chưa nói | `calculateTotal` chưa trừ khuyến mãi | **Đã sửa 14/11**: giảm % tiền dịch vụ (không giảm ship), chỉ đếm dịch vụ tính theo kg; lưu `discount_amount`, tính lại mỗi lần sửa đơn |
| C8 | **Thứ tự chuyển trạng thái** | Không lùi trạng thái | `updateStatus` cho đổi tự do | **Đã sửa 14/11**: `updateStatus` chỉ cho đi tới bước kế; chưa thu tiền không hoàn tất; đã thu không hủy |
| C9 | **Sơ đồ use case** | Đổi "Nhân viên" → "Nhân viên cửa hàng", đổi tên "Khách vãng lai" | Sơ đồ hiện tại vẫn dùng tên cũ | Chốt một lần rồi sửa cả sơ đồ và tài liệu |
| C10 | Quan hệ Order – Payment | Mỗi đơn một lần trả | Code `@OneToOne`, class diagram vẽ 1–* | Thống nhất `1–1` |

---

## 8. Phân công theo use case

| Thành viên | Use case |
|---|---|
| Phạm Quốc Khánh | Tạo đơn tại quầy, Đặt hàng, Quản lý đơn hàng, Quản lý phương thức thanh toán, Tra cứu đơn hàng, Tra cứu (chung); ghép code |
| Lê Thanh Kha | Quản lý giao nhận, Lấy hàng, Giao hàng, Tra cứu lịch sử giao hàng, Quản lý chương trình khuyến mãi, Tra cứu khuyến mãi |
| Huỳnh Hoài Thanh | Đăng ký tài khoản, Quản lý thông tin cá nhân, Quản lý khách hàng, Tra cứu khách hàng, Quản lý nhân viên, Tra cứu nhân viên, Quản lý giỏ dịch vụ, Báo cáo và thống kê |
| Chu Anh Khôi | Quản lý loại dịch vụ, Quản lý dịch vụ, Tra cứu dịch vụ, Đánh giá, Quản lý đánh giá, Tra cứu đánh giá, Tạo yêu cầu hỗ trợ, Xử lý yêu cầu hỗ trợ, Tra cứu yêu cầu hỗ trợ |

Đăng nhập, Đăng xuất làm chung khi tích hợp phân quyền.

---

## 9. Lịch sử thay đổi nghiệp vụ

Mỗi lần đổi quy tắc hoặc use case thì thêm 1 dòng ở đây (mới nhất ở trên), ghi rõ chỗ sửa trong code để truy vết.

| Ngày | Quy tắc / UC | Thay đổi | Chỗ sửa trong code |
|---|---|---|---|
| 15/11/2026 | UC01, UC02, phân quyền theo vai trò | API được bảo vệ phía server: đăng nhập theo phiên, mỗi vai chỉ gọi được API của mình (quản lý / quầy / shipper / khách); khách chỉ xem, sửa dữ liệu của chính mình; shipper chỉ thao tác lượt của mình. Tra cứu đơn không cần đăng nhập phải đúng mã + SĐT (server kiểm). Mật khẩu lưu BCrypt | `security/` (`SecurityConfig`, `CurrentUser`, `Passwords`, `PasswordMigration`), `AuthController` (login lưu phiên, `logout`), `GET /api/orders/lookup`; `services/api.js` (hết phiên thì về trang đăng nhập); Postman thêm KH-00, KH-34 → KH-39 |
| 14/11/2026 | R4, R9 (dữ liệu mẫu, test) | Dữ liệu mẫu sửa cho khớp nghiệp vụ: cờ lấy / giao tận nhà khớp phí ship, chỉ đơn đã hoàn thành mới có thanh toán, đơn 5 có lượt ship giao đang chờ. Bộ Postman phần Khánh cập nhật theo nghiệp vụ mới (đặt online có ngày + buổi, thu tiền khi giặt xong, thu xong tự hoàn tất): 35 request, 73 kiểm tra đạt | `database/sample-data/sample_data.sql`; `postman/collections/KKKT - Khánh (Đơn hàng)` (thêm KH-21b, KH-21c; KH-26 đổi thành kiểm tra tự hoàn tất) |
| 14/11/2026 | UC18, R14 | Quản lý **chỉ ẩn** đánh giá vi phạm, **không xoá** (giữ lịch sử, khách không đánh giá lại được đơn cũ). Đánh giá bị ẩn không hiện ở trang dịch vụ, không tính điểm trung bình; khách viết vẫn thấy kèm thông báo | `Review.hidden`, `PUT /api/reviews/{id}/toggle-hidden`; bỏ `DELETE /api/reviews/{id}`; `admin/DanhGia.jsx`, `customer/KhachDanhGia.jsx` |
| 14/11/2026 | UC15 | Dịch vụ không trùng tên, đơn vị chỉ KG / ITEM; ảnh chọn từ máy | `ServiceController.applyRequest`, `ServiceRepository.findFirstByNameIgnoreCase`; `Service.imageUrl` đổi sang LONGTEXT; `admin/DichVu.jsx` |
| 14/11/2026 | UC21, UC06 | Khách bị khoá không đặt đơn online được | `OrderService.createOnlineOrder` |
| 16/11/2026 | 3.1, 4.5, C6 | Tách Quản lý và Nhân viên đúng sơ đồ use case: quản lý không còn tạo đơn, xử lý đơn, kiểm đồ, phân công ship, trả lời hỗ trợ (menu và API, API trả 403); Giao nhận của quản lý chỉ còn khu vực, phí, buổi; Tra cứu của quản lý: nhân viên, dịch vụ, khuyến mãi. Sơ đồ use case thêm đường Quản lý – Tra cứu | `SecurityConfig`, `App.jsx`, `AdminLayout.jsx`, `admin/GiaoNhan.jsx`, `staff/TraCuu.jsx`, `admin/KhachHang.jsx`, `documents/use-case/UseCase_KKKT.drawio` |
| 14/11/2026 | R4, R9, UC10 | Khách tới quầy lấy đơn hẹn giao tận nhà: thôi giao, trừ phí chiều giao, đóng lượt ship giao. Khách tự mang đồ tới đơn hẹn ship lấy: trừ phí chiều lấy, đóng lượt ship lấy. Quầy không thu khi đơn đang được ship giao | `PaymentService.pay`, `OrderService.updateStatus`, `Order.dropLeg`, `DeliveryAssignmentRepository.closeOpen`; `staff/ChiTietDon.jsx`, `staff/DonHang.jsx` |
| 14/11/2026 | UC10, UC12, UC13 | Huỷ đơn hoặc tiệm làm thay ship thì lượt ship còn mở được đóng (chưa đi thì xoá, đang đi thì đánh dấu không thành), không còn lượt "treo" | `DeliveryAssignmentRepository.closeOpen` |
| 14/11/2026 | R10, 4.3.1, C6 | Nhân viên quầy được phân công ship; màn phân công gom đơn theo phường, tick nhiều đơn rồi phân một lần | `App.jsx`, `AdminLayout.jsx`, `admin/GiaoNhan.jsx` |
| 14/11/2026 | R4, R5, UC06 (C3, C4) | Đặt hàng chọn riêng cách gửi đồ và cách nhận lại, lưu ngày + buổi lấy / giao, phí theo số chiều tận nhà | `Order` (`isDelivery`, `pickupDate/Session`, `returnDate/Session`), `OrderService`, `customer/DatLich.jsx` |
| 14/11/2026 | R9, C1, C7, C8 | Thu tiền khi nhận lại đồ; khuyến mãi trừ vào đơn; trạng thái đi từng bước | `PaymentService`, `OrderService` (xem mục 7) |
| 28/11/2026 | R15, R16, R17, UC10, UC12 | Giữ đồ tối đa 30 ngày (nhãn "Quá hạn giữ đồ" ở màn nhân viên); lấy hụt 2 lần thì huỷ đơn; từ "Đang giặt" trở đi không huỷ đơn | `Order.readyDate`, `OrderService.updateStatus` (`HOLD_DAYS`), `DeliveryAssignmentService.reportFailure`; `staff/DonHang.jsx`, `staff/ChiTietDon.jsx` |
