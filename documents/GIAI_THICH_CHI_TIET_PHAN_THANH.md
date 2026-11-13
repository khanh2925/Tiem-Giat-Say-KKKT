# Giải thích chi tiết code và luồng hoạt động phần Thanh

> Đối chiếu ngày 27/10/2026 với code hiện tại và sheet **Thanh** trong [Test_API_GiatSay_KKKT.xlsx](./Test_API_GiatSay_KKKT.xlsx). Tài liệu giải thích bằng cách đọc mã nguồn, không phải kết quả chạy thử API mới. Các số liệu ghi là minh họa không đại diện cho dữ liệu đang chạy.

## Mục lục

1. [Phạm vi phần Thanh](#1-phạm-vi-phần-thanh)
2. [Hiểu chương trình như một tiệm giặt sấy](#2-hiểu-chương-trình-như-một-tiệm-giặt-sấy)
3. [Từ điển đọc code](#3-từ-điển-đọc-code)
4. [Các dữ liệu liên quan](#4-các-dữ-liệu-liên-quan)
5. [Đăng ký tài khoản](#5-đăng-ký-tài-khoản)
6. [Thông tin cá nhân](#6-thông-tin-cá-nhân)
7. [Quản lý và tra cứu khách hàng](#7-quản-lý-và-tra-cứu-khách-hàng)
8. [Địa chỉ khách hàng](#8-địa-chỉ-khách-hàng)
9. [Quản lý và tra cứu nhân viên](#9-quản-lý-và-tra-cứu-nhân-viên)
10. [Giỏ dịch vụ và từng dòng CartDetailRepository](#10-giỏ-dịch-vụ-và-từng-dòng-cartdetailrepository)
11. [Từng luồng xử lý giỏ dịch vụ](#11-từng-luồng-xử-lý-giỏ-dịch-vụ)
12. [Báo cáo và thống kê](#12-báo-cáo-và-thống-kê)
13. [Đối chiếu từng ca trong sheet Thanh](#13-đối-chiếu-từng-ca-trong-sheet-thanh)
14. [Điều đã có và điều chưa được code bảo đảm](#14-điều-đã-có-và-điều-chưa-được-code-bảo-đảm)
15. [Kịch bản trình bày và câu hỏi thường gặp](#15-kịch-bản-trình-bày-và-câu-hỏi-thường-gặp)
16. [Phụ lục code và bản đồ file](#16-phụ-lục-code-và-bản-đồ-file)

## 1. Phạm vi phần Thanh

Mục 8 của [Nghiệp vụ và chức năng](./requirements/NghiepVu_ChucNang.md) phân công **Huỳnh Hoài Thanh** làm 8 use case. Sheet Thanh ghi các ca kiểm thử tương ứng:

| Nhiệm vụ | Hiểu theo đời thường | Dòng sheet có nội dung liên quan |
| --- | --- | --- |
| Đăng ký tài khoản | Khách tạo tài khoản mới | 7–10 |
| Quản lý thông tin cá nhân | Xem và sửa hồ sơ tài khoản | 13–17, có dòng trống |
| Quản lý khách hàng | Thêm, sửa, ngưng hoạt động, địa chỉ | 18–39, có dòng trống |
| Tra cứu khách hàng | Tìm theo tên, email, điện thoại | 40–41 |
| Quản lý nhân viên | Thêm, sửa, ngưng hoạt động nhân viên | 42–51 |
| Tra cứu nhân viên | Tìm và xem chi tiết nhân viên | 52–54 |
| Quản lý giỏ dịch vụ | Chọn dịch vụ, đổi lượng, bỏ dịch vụ, xem tiền | 55–68 |
| Báo cáo và thống kê | Tổng hợp đơn, khách, doanh thu, dịch vụ, shipper | 69–78, có dòng trống |

Tài liệu giải thích đủ các nhóm trên và đi sâu vào [CartDetailRepository.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/repositories/CartDetailRepository.java) mà bạn chọn. Đăng nhập và đăng xuất được phân công làm chung khi tích hợp phân quyền. Đặt hàng và thu tiền là các phần liên quan để hiểu giỏ và báo cáo.

Trong [Front-End](../Front-End), các vị trí giao diện hiện chủ yếu là tệp giữ chỗ. Các mô tả “bấm nút” dưới đây giải thích cách giao diện có thể gọi API. Phần đã đối chiếu thực tế là code Back-End.

## 2. Hiểu chương trình như một tiệm giặt sấy

### 2.1. Khách muốn thêm 2 kg giặt sấy thì chuyện gì xảy ra?

1. Khách chọn dịch vụ và nhập số lượng trên giao diện.
2. Giao diện gửi yêu cầu tới máy chủ.
3. Controller nhận yêu cầu và chuyển đến đúng chức năng.
4. Service kiểm tra dữ liệu và quy tắc nghiệp vụ.
5. Repository tìm và lưu thông tin trong cơ sở dữ liệu.
6. Service tính lại giỏ, tạo thông tin trả về.
7. Controller gửi kết quả để giao diện hiển thị.

```mermaid
sequenceDiagram
    actor K as Người gọi API
    participant C as Controller
    participant S as Service
    participant R as Repository
    participant D as MariaDB
    K->>C: URL và dữ liệu yêu cầu
    C->>S: Gọi chức năng
    S->>S: Kiểm tra điều kiện
    S->>R: Tìm hoặc lưu dữ liệu
    R->>D: Thực hiện truy vấn
    D-->>R: Kết quả
    R-->>S: Đối tượng Java
    S-->>C: Dữ liệu phản hồi
    C-->>K: HTTP và JSON
```

Nếu trình đọc không hiện sơ đồ: đọc theo thứ tự **Người gọi → Controller → Service → Repository → cơ sở dữ liệu**, rồi kết quả quay ngược lại.

| Thành phần | Ví như ở tiệm | Công việc |
| --- | --- | --- |
| Front-End | Mặt quầy và biểu mẫu khách nhìn | Nhận thao tác, hiển thị kết quả |
| Back-End | Bộ phận xử lý phía sau quầy | Kiểm tra và thực hiện yêu cầu |
| Controller | Người tiếp nhận | Đọc yêu cầu, trả mã kết quả |
| Service | Người nắm quy định của tiệm | Quyết định được làm gì, làm theo bước nào |
| Repository | Người tra và ghi sổ | Đọc, thêm, sửa, xóa dữ liệu |
| Entity | Mẫu hồ sơ lưu trong sổ | Đại diện dữ liệu được lưu |
| Request DTO | Phiếu khách nộp | Dữ liệu đầu vào |
| Response DTO | Phiếu kết quả | Dữ liệu gửi lại |
| MariaDB | Tủ hồ sơ | Giữ dữ liệu lâu dài |

Dự án dùng Java 21, Spring Boot 3.5.7, Spring Data JPA và MariaDB theo [pom.xml](../Back-End/pom.xml). Java là ngôn ngữ. Spring Boot giúp dựng máy chủ. JPA giúp thao tác dữ liệu bằng đối tượng. Hibernate thường là thành phần chuyển các thao tác JPA thành truy vấn.

### 2.2. Cách đọc API và JSON

Ví dụ `PUT /api/carts/7/items/5`: PUT là cập nhật; carts là nhóm giỏ; 7 là **mã khách**, còn 5 là **mã dòng giỏ**. Hai số này không phải mã dịch vụ và mã giỏ.

| Từ | Hiểu là |
| --- | --- |
| GET | Xem, hỏi dữ liệu |
| POST | Gửi yêu cầu tạo hoặc thêm |
| PUT | Cập nhật |
| DELETE | Yêu cầu loại bỏ, cách loại bỏ phụ thuộc Service |
| URL | Địa chỉ chức năng |
| Body | Nội dung gửi kèm |
| Query parameter | Thông tin sau dấu ?, ví dụ keyword=An |
| JSON | Phiếu điện tử gồm tên trường và giá trị |

```json
{ "serviceId": 1, "quantity": 2 }
```

Nghĩa là chọn dịch vụ mã 1 với số lượng 2. Đó là 2 kg hay 2 món phải xem đơn vị của dịch vụ.

| HTTP | Ý nghĩa |
| --- | --- |
| 200 | Thành công, thường có dữ liệu |
| 201 | Tạo mới thành công |
| 204 | Thành công, không có nội dung phản hồi |
| 400 | Yêu cầu/dữ liệu không hợp lệ |
| 404 | Không tìm thấy đối tượng cần dùng trong luồng |
| 500 | Lỗi máy chủ chưa được chuyển thành phản hồi thích hợp |

DELETE tài khoản trong phần Thanh là ngưng hoạt động. DELETE dòng giỏ là xóa bản ghi chi tiết giỏ. Không suy ra cách xóa chỉ từ tên phương thức HTTP.

## 3. Từ điển đọc code

### 3.1. Tên và kiểu dữ liệu

| Cú pháp | Nghĩa dễ hiểu |
| --- | --- |
| class | Bản thiết kế một loại đối tượng |
| object | Một dữ liệu cụ thể tạo từ bản thiết kế |
| interface | Danh sách những công việc cho phép gọi |
| method | Một công việc có tên, ví dụ addItem |
| parameter | Dữ liệu đưa vào công việc, ví dụ customerId |
| return | Đưa kết quả về nơi gọi |
| new | Tạo đối tượng trong bộ nhớ, chưa nhất thiết đã lưu database |
| public | Có thể được mã ở nơi khác gọi |
| private | Chỉ dùng bên trong lớp |
| final | Không gán lại biến tham chiếu sau khởi tạo |
| Long | Số nguyên dạng đối tượng, có thể null, thường dùng cho mã |
| long | Số nguyên nguyên thủy, thường dùng để đếm |
| double | Số có phần thập phân, ví dụ 2.5 kg |
| String | Chuỗi chữ, gồm cả điện thoại vì cần giữ số 0 đầu |
| boolean | Đúng hoặc sai |
| Boolean | Đúng, sai hoặc null |
| List | Danh sách nhiều phần tử |
| Map | Bảng theo khóa, ví dụ COMPLETED → 3 |
| null | Chưa có giá trị/không có đối tượng |

`getName()` là đọc tên. `setName(...)` là đặt tên. `this.name = name` là chép đầu vào vào thuộc tính của đối tượng. `new Customer()` chỉ tạo một khách trong bộ nhớ; `save(...)` mới đưa thay đổi vào quá trình lưu dữ liệu.

### 3.2. Điều kiện và xử lý lỗi

- `if`: nếu điều kiện đúng thì làm.
- `for`: lần lượt xử lý các phần tử.
- `continue`: bỏ phần còn lại của lượt hiện tại.
- `throw`: dừng luồng bằng một lỗi.
- `try/catch`: thử thực hiện rồi bắt loại lỗi đã dự kiến.
- `a || b`: a hoặc b; `a && b`: a và b; `!a`: đảo giá trị đúng/sai.
- `== null`: kiểm tra chưa có giá trị; `= null`: gán giá trị.
- `điều_kiện ? A : B`: đúng lấy A, sai lấy B.

`Optional<CartDetail>` là chiếc hộp có thể có một dòng giỏ hoặc không có gì. `orElse(null)` lấy null nếu trống. `orElseGet(() -> ...)` chạy đoạn dự phòng nếu trống. `orElseThrow(() -> ...)` báo lỗi nếu trống. Optional không phải một danh sách nhiều dòng.

`stream().filter(...).map(...).toList()` giống dây chuyền: đưa danh sách vào → giữ những phần tử đúng điều kiện → chuyển từng phần tử sang dạng khác → gom lại thành danh sách. `x -> x.getName()` đọc là “với x, lấy tên của x”. `this::toResponse` là chỉ dẫn sử dụng phương thức chuyển dữ liệu sang phản hồi.

### 3.3. Các nhãn @

| Nhãn | Công dụng |
| --- | --- |
| @RestController | Nơi tiếp nhận và trả dữ liệu API |
| @RequestMapping | Địa chỉ gốc của nhóm API |
| @GetMapping / @PostMapping / @PutMapping / @DeleteMapping | Gắn đường dẫn và thao tác HTTP với phương thức |
| @PathVariable | Lấy mã trong đường dẫn |
| @RequestParam | Lấy tham số sau dấu ? |
| @RequestBody | Đọc JSON đầu vào |
| @Service | Đánh dấu lớp xử lý nghiệp vụ cho Spring quản lý |
| @Entity | Đối tượng ánh xạ vào dữ liệu lưu trữ |
| @Id | Trường mã nhận diện |
| @GeneratedValue | Mã được sinh khi lưu |
| @OneToOne | Quan hệ một với một |
| @OneToMany / @ManyToOne | Quan hệ một với nhiều / nhiều với một |
| @JoinColumn | Cột giữ mã liên kết |
| @Transactional | Gom công việc dữ liệu trong một giao dịch |
| @Transactional(readOnly = true) | Khai báo luồng chủ yếu đọc |
| @Enumerated(EnumType.STRING) | Lưu tên enum bằng chữ |
| @JsonInclude(NON_NULL) | Bỏ trường null khỏi JSON phản hồi |

Giao dịch giống một bộ hồ sơ cần làm trọn bộ. Khi một phương thức được Spring áp dụng giao dịch và ném RuntimeException ra ngoài, mặc định các thay đổi trong giao dịch được hoàn tác. Giao dịch không tự giải quyết mọi tình huống hai người thao tác cùng lúc.

Spring tạo và truyền các Repository vào constructor của Service, rồi truyền Service vào Controller. Đây là dependency injection: mỗi bộ phận nhận sẵn công cụ cần dùng.

## 4. Các dữ liệu liên quan

Nguồn chính: [User.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/entities/User.java), [Customer.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/entities/Customer.java), [Employee.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/entities/Employee.java).

User có phần chung: id, email, password, phoneNumber, name, dateOfBirth, active. Customer kế thừa User và thêm danh sách địa chỉ. Employee kế thừa User và thêm ngày vào làm, địa chỉ, trạng thái, ca làm, vai trò.

`@Inheritance(strategy = InheritanceType.JOINED)` nghĩa là phần chung và phần riêng được lưu ở các bảng liên quan bằng cùng mã. Lưu Customer qua JPA sẽ xử lý phần User và phần Customer, Service không cần tự viết hai lệnh save riêng cho hai bảng.

```text
Khách mã 7
  ├─ User: thông tin chung
  ├─ Customer: phần khách hàng
  ├─ nhiều Address → mỗi địa chỉ thuộc một DeliveryArea
  └─ một Cart theo mô hình nghiệp vụ
       ├─ CartDetail mã 5 → Service mã 1, lượng 2
       └─ CartDetail mã 6 → Service mã 2, lượng 1

Nhân viên mã 9
  ├─ User: thông tin chung
  └─ Employee → Role, ca làm, trạng thái
```

Khóa ngoại là cột giữ mã dữ liệu liên quan. Ví dụ cart_id nói dòng chi tiết thuộc giỏ nào. Các mã khách, giỏ, dòng giỏ, dịch vụ có thể khác nhau hoàn toàn.

Request là dữ liệu người dùng gửi. Entity là dữ liệu để lưu. Response là dữ liệu đã chọn để trả. [AccountResponse.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/dtos/response/AccountResponse.java) không có password, nên những API dùng DTO này không trả mật khẩu. Việc không trả mật khẩu không chứng minh mật khẩu đã được băm lúc lưu.


## 5. Đăng ký tài khoản

Code: [AuthController.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/controllers/AuthController.java), [AccountService.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/services/AccountService.java), [UserRepository.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/repositories/UserRepository.java). Sheet: dòng 7–10.

### 5.1. Kiểm tra nhóm API

`GET /api/auth` trả một thông báo nhóm API đang hoạt động và đường dẫn đăng ký. Nó không đăng nhập, không tạo tài khoản và không kiểm tra mật khẩu.

### 5.2. Đăng ký một khách mới

```http
POST /api/auth/register
Content-Type: application/json
```

```json
{
  "email": "an.moi@example.com",
  "password": "123456",
  "name": "Nguyễn Văn An",
  "phoneNumber": "0909000101",
  "dateOfBirth": "2002-01-01"
}
```

Ví dụ minh họa, email và điện thoại phải chưa thuộc tài khoản nào.

| Bước | Code làm gì? | Vì sao cần? |
| --- | --- | --- |
| 1 | Controller đọc JSON thành RegisterRequest | Biến phiếu điện tử thành dữ liệu Java |
| 2 | Gọi AccountService.register | Chuyển tới nơi xử lý nghiệp vụ |
| 3 | require kiểm tra email, mật khẩu, tên | Không tạo hồ sơ thiếu thông tin chính |
| 4 | Kiểm tra email qua existsByEmailIgnoreCase | Không nhận email trùng, không phân biệt hoa/thường |
| 5 | validatePhoneNumber kiểm tra điện thoại | Bắt buộc, không rỗng, không trùng toàn bộ User |
| 6 | Tạo Customer, chép các trường | Chuẩn bị hồ sơ khách |
| 7 | setActive(true) | Khách đăng ký mới được đánh dấu hoạt động |
| 8 | customerRepository.save | Lưu dữ liệu |
| 9 | toResponse | Chọn dữ liệu trả về, bỏ mật khẩu |
| 10 | Controller trả 201 | Báo tạo thành công |

`trim()` bỏ khoảng trắng ở hai đầu. Ví dụ “  Nguyễn Văn An  ” thành “Nguyễn Văn An”. `isBlank()` phát hiện cả chuỗi chỉ có dấu cách. Số điện thoại được kiểm tra ở UserRepository nên một số đã thuộc nhân viên cũng không được dùng để đăng ký khách mới.

Nếu lỗi dữ liệu xảy ra, Service ném IllegalArgumentException. Controller bắt lỗi và trả 400 kèm nội dung thông báo. Kiểm tra có thứ tự: nếu đồng thời thiếu tên và trùng số điện thoại, chương trình có thể báo thiếu tên trước vì chưa chạy tới kiểm tra điện thoại.

### 5.3. Đọc một câu code then chốt

```java
return toResponse(customerRepository.save(user));
```

Đọc từ trong ra ngoài: lưu user → nhận đối tượng sau lưu, thường đã có mã → chuyển thành AccountResponse → trả về Controller. Đăng ký hiện chưa tự phát token hay tự tạo phiên đăng nhập. Luồng đăng ký cũng chưa tự tạo giỏ; giỏ có thể được tạo khi API giỏ được gọi.

## 6. Thông tin cá nhân

Code: [ProfileController.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/controllers/ProfileController.java) và [AccountService.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/services/AccountService.java). Sheet: dòng 13–17.

### 6.1. Xem danh sách và hồ sơ

- `GET /api/users`: lấy toàn bộ tài khoản, gồm khách và nhân viên. Service dùng findAll, chuyển từng người sang AccountResponse rồi gom thành danh sách.
- `GET /api/users/7`: tìm User mã 7; có thì trả 200 và hồ sơ, không có thì trả 404 không có body trong Controller này.

Câu `findById(id).map(this::toResponse).orElse(null)` nghĩa là: tìm người → nếu có chuyển sang phiếu phản hồi → nếu không có trả null. Controller xem kết quả null để chọn 404.

### 6.2. Cập nhật hồ sơ

```http
PUT /api/users/7/profile
```

```json
{
  "name": "Nguyễn Văn An cập nhật",
  "phoneNumber": "0909000102",
  "dateOfBirth": "2002-05-10",
  "password": "mat-khau-moi"
}
```

1. Tìm User bằng id. Không thấy: trả null, Controller trả 404.
2. Mật khẩu có giá trị và không chỉ là dấu cách: thay mật khẩu.
3. Tên có giá trị và không chỉ là dấu cách: thay tên đã trim.
4. Có gửi phoneNumber: bắt buộc kiểm tra không rỗng và không trùng người khác.
5. Có dateOfBirth: cập nhật ngày sinh.
6. Lưu User, chuyển thành AccountResponse, trả 200.

`existsByPhoneNumberAndIdNot(số, id)` nghĩa là tìm người có số đó **nhưng mã khác người đang sửa**. Nhờ thế người dùng được giữ số của chính mình.

| Dữ liệu gửi | Hành vi code hiện tại |
| --- | --- |
| Bỏ name hoặc name rỗng | Giữ tên hiện tại |
| Bỏ password hoặc password rỗng | Giữ mật khẩu hiện tại |
| Bỏ phoneNumber | Giữ số hiện tại |
| phoneNumber chỉ có dấu cách | Báo 400 |
| phoneNumber trùng người khác | Báo 400 |
| Bỏ dateOfBirth | Giữ ngày sinh hiện tại |

API hồ sơ này không có bước cập nhật email. Nó cũng không đòi nhập mật khẩu cũ trong phương thức đang đọc. Quyền sửa đúng người cần được bổ sung bởi lớp xác thực/phân quyền, không thể suy ra từ việc URL có id.

## 7. Quản lý và tra cứu khách hàng

Code: [CustomerController.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/controllers/CustomerController.java), [CustomerService.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/services/CustomerService.java), [CustomerRepository.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/repositories/CustomerRepository.java).

### 7.1. Danh sách, tìm kiếm, chi tiết

| API | Controller gọi | Kết quả |
| --- | --- | --- |
| GET /api/customers | findAll(keyword) với keyword thiếu | Danh sách toàn bộ khách |
| GET /api/customers?keyword=0901 | findAll(keyword) | Khách khớp tên hoặc email hoặc điện thoại |
| GET /api/customers/7 | findById(7) | Một khách hoặc 404 |

Nếu keyword null hoặc chỉ có khoảng trắng, lấy tất cả. Ngược lại gọi phương thức tên dài:

```java
findByNameContainingIgnoreCaseOrEmailContainingIgnoreCaseOrPhoneNumberContaining(
    keyword, keyword, keyword);
```

Tách nghĩa: tên chứa từ khóa, không phân biệt hoa/thường **HOẶC** email chứa từ khóa, không phân biệt hoa/thường **HOẶC** điện thoại chứa từ khóa. Truyền ba lần keyword vì có ba điều kiện. Ví dụ “an” có thể khớp tên “Nguyễn Văn An” hoặc email có đoạn “an”. Không khớp ai thì trả danh sách rỗng, không phải 404.

“Quản lý khách hàng” và “Tra cứu khách hàng” là hai mục nghiệp vụ, nhưng dùng chung Service/Repository vì cùng thao tác một tập dữ liệu. Danh sách hiện không lọc bỏ khách active=false, nên khách ngưng hoạt động vẫn có thể xuất hiện.

### 7.2. Thêm khách hàng

`POST /api/customers` dùng CustomerRequest. Đây là luồng quản lý tạo khách, khác đường dẫn đăng ký nhưng cùng tạo Entity Customer.

1. validateNew bắt buộc email, mật khẩu, họ tên; kiểm tra trùng email; kiểm tra điện thoại.
2. Tạo Customer.
3. copy chép những trường có gửi. Email, tên, số điện thoại được trim. Mật khẩu chỉ chép nếu không rỗng.
4. active không gửi thì mặc định true; có gửi thì dùng giá trị gửi.
5. save và toResponse. Controller trả 201.

### 7.3. Sửa khách hàng

`PUT /api/customers/7`:

1. Tìm Customer. Không có: 404.
2. Nếu có email mới khác email cũ, kiểm tra đã bị tài khoản khác dùng chưa.
3. Nếu có số điện thoại, kiểm tra hợp lệ và không trùng người khác.
4. copy dữ liệu vào Customer.
5. Nếu có active, cập nhật active.
6. Lưu và trả 200.

API quản lý này cho cập nhật email và active. API sửa hồ sơ cá nhân ở mục 6 không cập nhật hai trường đó. Cũng cần chú ý luồng update không gọi lại toàn bộ validateNew; do đó không nên nói mọi quy tắc tạo mới đều được kiểm tra y hệt khi sửa.

### 7.4. Ngưng hoạt động thay vì xóa khách

`DELETE /api/customers/7` gọi deactivate:

```java
customer.setActive(false);
customerRepository.save(customer);
```

Nếu không có khách: false → 404. Nếu có: đổi active=false → true → 204. Bản ghi vẫn tồn tại, đơn cũ vẫn có thể liên hệ tới khách. Vì thế gọi GET sau DELETE vẫn có thể trả 200 với active=false, đúng như dòng 37–38 của sheet.

Trong chính các phương thức giỏ đang đọc chưa có điều kiện chặn khách active=false. Đừng hiểu rằng đổi active tự khiến mọi chức năng khác bị khóa.

## 8. Địa chỉ khách hàng

Code nằm trong [CustomerService.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/services/CustomerService.java) và [AddressRepository.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/repositories/AddressRepository.java). Sheet: dòng 26–36 có nội dung.

### 8.1. Xem địa chỉ

`GET /api/customers/7/addresses`:

1. ensureCustomer kiểm tra khách tồn tại.
2. Tìm các địa chỉ có customer.id=7.
3. Chuyển từng Address thành AddressResponse, gồm mã, địa chỉ, mặc định và thông tin khu vực nếu có.
4. Trả danh sách. Khách tồn tại nhưng chưa có địa chỉ: trả mảng rỗng.

Khách không tồn tại: ensureCustomer ném ResourceNotFoundException. [ApiExceptionHandler.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/controllers/ApiExceptionHandler.java) bắt loại lỗi đó và trả 404 với trường message. Đây là nhánh lỗi khác với nhiều API trả 404 không body.

### 8.2. Thêm địa chỉ

```http
POST /api/customers/7/addresses
```

```json
{
  "address": "12 Nguyễn Văn Lượng",
  "isDefault": true,
  "deliveryAreaId": 1
}
```

1. Kiểm tra khách.
2. Kiểm tra địa chỉ không null và không chỉ có khoảng trắng.
3. Tạo Address, gắn Customer, trim nội dung địa chỉ.
4. isDefault chỉ là true nếu người gọi gửi true; thiếu thì false.
5. deliveryAreaId bắt buộc.
6. Tìm khu vực giao nhận. Không có: lỗi 400.
7. Khu vực có nhưng đang tạm ngưng: lỗi 400.
8. Gắn khu vực vào địa chỉ.
9. Nếu địa chỉ mới là mặc định, clearDefault bỏ mặc định các địa chỉ cũ của khách.
10. Lưu và trả 201.

Ví dụ: khách có A đang mặc định. Thêm B với isDefault=true thì A thành false và B thành true. clearDefault đọc các địa chỉ, đặt false và lưu từng địa chỉ. Toàn luồng addAddress có giao dịch; lỗi RuntimeException thoát ra sẽ làm hoàn tác theo mặc định. Quy tắc này xử lý luồng thông thường, chưa phải cam kết chống mọi trường hợp thêm đồng thời.

### 8.3. Xóa địa chỉ

`DELETE /api/customers/7/addresses/5` gọi `findByIdAndCustomerId(5,7)`. Điều kiện kép đòi địa chỉ mã 5 phải thuộc khách mã 7. Không có hoặc thuộc khách khác: 404. Đúng: xóa bản ghi địa chỉ và trả 204. Xóa lại: 404.

Code hiện không tự chọn địa chỉ khác làm mặc định sau khi xóa địa chỉ mặc định. Cũng chưa có endpoint sửa địa chỉ trong Controller này, dù nghiệp vụ mong muốn có thể sửa địa chỉ.

## 9. Quản lý và tra cứu nhân viên

Code: [EmployeeController.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/controllers/EmployeeController.java), [EmployeeService.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/services/EmployeeService.java), [EmployeeRepository.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/repositories/EmployeeRepository.java). Sheet: dòng 42–54.

### 9.1. Xem và tìm

`GET /api/employees` lấy tất cả nhân viên. Thêm `?keyword=ship` để tìm tên/email/điện thoại chứa từ khóa. Quy tắc tìm giống khách hàng. `GET /api/employees/9` lấy một nhân viên, không có thì 404. Tìm kiếm không có kết quả trả danh sách rỗng.

### 9.2. Tạo nhân viên

```http
POST /api/employees
```

```json
{
  "email": "nv.moi@kkkt.vn",
  "password": "123456",
  "name": "Nhân viên mới",
  "phoneNumber": "0908000101",
  "joinDate": "2026-10-27",
  "address": "Gò Vấp",
  "workStatus": "PROBATION",
  "shift": "AFTERNOON",
  "roleId": 2
}
```

1. validateNew kiểm tra email, mật khẩu, tên, điện thoại và trùng lặp.
2. Tạo Employee, copy dữ liệu.
3. active mặc định true nếu không gửi.
4. workStatus mặc định PROBATION nếu không gửi.
5. role(roleId) tìm Role theo mã. Có mã nhưng không tìm thấy: báo 400. Nếu không gửi roleId, hàm trả null, code hiện cho phép chưa gắn vai trò.
6. Lưu, chuyển thành AccountResponse, trả 201.

| Trường | Các giá trị trong code | Nghĩa |
| --- | --- | --- |
| workStatus | INACTIVE, ACTIVE, PROBATION | Nghỉ/ngưng làm, làm chính thức, thử việc |
| shift | MORNING, AFTERNOON, EVENING, FULL_TIME | Sáng, chiều, tối, toàn thời gian |

Theo dữ liệu mẫu, roleId 1 là ADMIN, 2 là STAFF, 3 là SHIPPER. Đây là dữ liệu mẫu, không phải mọi database đều bắt buộc dùng đúng các mã đó. Enum là danh sách giá trị được định sẵn. Gửi KHONG_HOP_LE có thể bị Spring từ chối ngay khi chuyển JSON sang EmployeeRequest, trước khi Service chạy.

### 9.3. Sửa và ngưng hoạt động

`PUT /api/employees/9`: tìm nhân viên → kiểm tra email và số mới nếu có → copy dữ liệu → cập nhật active, workStatus, role nếu có gửi → lưu → 200. Không tìm thấy trả 404.

`DELETE /api/employees/9`: đặt active=false và workStatus=INACTIVE, lưu, trả 204. GET lại vẫn thấy nhân viên. Hai trường active và workStatus khác ý nghĩa: một trường nói tình trạng tài khoản, một trường nói trạng thái làm việc. deactivate đồng bộ hai trường này; các cập nhật khác không tự bảo đảm mọi tổ hợp đều hợp lý.

### 9.4. Vì sao nhân viên trả nhiều trường hơn khách?

EmployeeService.toResponse gọi AccountService.toResponse để chép phần chung, rồi bổ sung joinDate, address, workStatus, shift, roleId, roleName và đặt accountType=EMPLOYEE. CustomerService đặt accountType=CUSTOMER. Các trường null được AccountResponse bỏ khỏi JSON nhờ nhãn JsonInclude.


## 10. Giỏ dịch vụ và từng dòng CartDetailRepository

### 10.1. Giỏ là danh sách dự định sử dụng dịch vụ

Khách dự định giặt 2 kg quần áo và 1 chăn thì giỏ có hai dòng. Giỏ chưa phải đơn hàng, chưa phải phiếu thu và chưa chứng minh khách đã gửi đồ. Số lượng trong giỏ là dự kiến.

Nguồn: [Cart.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/entities/Cart.java), [CartDetail.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/entities/CartDetail.java), [CartRepository.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/repositories/CartRepository.java).

| Đối tượng | Nhiệm vụ | Ví dụ minh họa |
| --- | --- | --- |
| Customer | Ai sử dụng giỏ? | Khách mã 7 |
| Cart | Giỏ nào của khách? | Giỏ mã 4, thuộc khách 7 |
| CartDetail | Một dòng đã chọn trong giỏ | Dòng mã 5, nằm trong giỏ 4 |
| Service (Entity) | Dịch vụ gì, giá bao nhiêu? | Dịch vụ mã 1, 15.000 đồng/kg |

CartDetail có id, quantity, cart, service. Nó không lưu một cột riêng cho đơn giá, thành tiền hay tổng giỏ. Các số tiền được tính khi tạo phản hồi từ giá hiện tại của Service.

### 10.2. Toàn bộ tệp bạn chọn

Nguồn: [CartDetailRepository.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/repositories/CartDetailRepository.java).

```java
package vn.edu.iuh.tiemgiatsaykkkt.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.edu.iuh.tiemgiatsaykkkt.entities.CartDetail;

import java.util.List;
import java.util.Optional;

public interface CartDetailRepository extends JpaRepository<CartDetail, Long> {
    List<CartDetail> findByCartId(Long cartId);
    Optional<CartDetail> findByCartIdAndServiceId(Long cartId, Long serviceId);
    Optional<CartDetail> findByIdAndCartId(Long id, Long cartId);
}
```

Tệp này ngắn vì nó khai báo các cách tìm dữ liệu. Quyết định cộng số lượng, kiểm tra dịch vụ tạm ngưng, tính tiền nằm trong [CartService.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/services/CartService.java).

### 10.3. Dòng 1: package

`package vn.edu.iuh.tiemgiatsaykkkt.repositories;`

Đây là địa chỉ phân loại của tệp trong chương trình. Giống ghi hồ sơ này thuộc ngăn “repositories”. Các tệp khác dùng địa chỉ đó để tham chiếu đúng loại cần dùng. Dấu chấm phân cách các cấp. Dấu chấm phẩy kết thúc một câu lệnh/khai báo.

### 10.4. Dòng 3: nhập JpaRepository

`import org.springframework.data.jpa.repository.JpaRepository;`

Thông báo rằng tệp sẽ dùng bộ chức năng truy cập dữ liệu sẵn có của Spring Data JPA. import không đọc database và không chạy một API. Nó chỉ giúp Java hiểu tên loại đang được sử dụng.

### 10.5. Dòng 4: nhập CartDetail

`import vn.edu.iuh.tiemgiatsaykkkt.entities.CartDetail;`

Repository này làm việc với Entity CartDetail, tức các dòng chi tiết giỏ. Không phải Entity Cart đại diện cho cả giỏ.

### 10.6. Dòng 6–7: List và Optional

`List` dùng khi có thể trả về nhiều dòng. `Optional` dùng khi mong đợi tối đa một dòng và cần biểu diễn trường hợp không tìm thấy. Đây là các loại của Java, không phải hai bảng database mới.

### 10.7. Dòng 9: khai báo Repository

`public interface CartDetailRepository extends JpaRepository<CartDetail, Long> {`

| Phần | Dịch ra tiếng Việt |
| --- | --- |
| public | Mã ở nơi khác có thể dùng kiểu này |
| interface | Khai báo bộ công việc để gọi |
| CartDetailRepository | Tên bộ công việc truy cập chi tiết giỏ |
| extends | Kế thừa các chức năng sẵn có |
| JpaRepository | Bộ thao tác dữ liệu của Spring |
| CartDetail | Loại đối tượng được quản lý |
| Long | Kiểu của mã nhận diện đối tượng |
| { ... } | Phạm vi các khai báo bên trong |

`Long` ở đây là kiểu id của CartDetail, không có nghĩa Repository chỉ tìm theo cartId. Vì extends JpaRepository nên dù không tự viết, code vẫn gọi được findById, findAll, save, delete, deleteAll và count.

- save(newDetail): lưu dòng mới khi đối tượng được xác định là mới.
- save(existingDetail): lưu/cập nhật đối tượng đã có theo cơ chế JPA.
- delete(detail): xóa dòng đó.
- deleteAll(list): xóa các đối tượng trong danh sách. Không nên khẳng định đây luôn là một lệnh SQL duy nhất.

### 10.8. Dòng 10: lấy tất cả dòng của một giỏ

`List<CartDetail> findByCartId(Long cartId);`

Đọc là: “Tìm những CartDetail mà cart.id bằng cartId được đưa vào, trả thành danh sách”.

- `findBy`: tìm theo điều kiện phía sau.
- `CartId`: trong mô hình hiện tại, đi từ CartDetail.cart đến Cart.id.
- `Long cartId`: đầu vào là mã giỏ.
- `List<CartDetail>`: kết quả là danh sách các dòng.

Ví dụ dữ liệu minh họa:

| id dòng | cart_id | service_id | quantity |
| --- | --- | --- | --- |
| 5 | 4 | 1 | 2 |
| 6 | 4 | 2 | 1 |
| 7 | 8 | 1 | 3 |

`findByCartId(4)` lấy dòng 5 và 6, không lấy dòng 7. Giỏ chưa có dòng nào thì kết quả là danh sách rỗng.

SQL tương đương về ý nghĩa, không phải cam kết SQL chính xác Hibernate sinh:

```sql
SELECT * FROM cart_detail WHERE cart_id = 4;
```

Trong code, phương thức này được dùng ở toResponse để đọc và tính toàn bộ giỏ; ở clear để tìm những dòng cần xóa.

### 10.9. Dòng 11: tìm một dịch vụ trong đúng giỏ

`Optional<CartDetail> findByCartIdAndServiceId(Long cartId, Long serviceId);`

Đọc là: “Tìm dòng có cart.id đúng mã giỏ **và** service.id đúng mã dịch vụ”. Cả hai điều kiện phải đúng cùng lúc.

```sql
SELECT * FROM cart_detail
WHERE cart_id = 4 AND service_id = 1;
```

Trong bảng minh họa, kết quả là dòng mã 5. Dòng 7 cũng dùng dịch vụ 1 nhưng thuộc giỏ 8 nên không được lấy.

Trong addItem: nếu tìm thấy thì cộng lượng mới vào lượng cũ; nếu không thấy thì tạo một CartDetail mới. Vì vậy thêm lại cùng dịch vụ bình thường sẽ gộp vào một dòng. Repository chỉ tìm dòng; phép cộng nằm trong Service.

Kiểu Optional mong đợi tối đa một kết quả. Nó không tự xóa các dòng trùng và không tự tạo ràng buộc duy nhất cho cặp giỏ–dịch vụ. Nếu database có nhiều dòng cùng cặp đó, truy vấn một kết quả có thể phát sinh lỗi.

### 10.10. Dòng 12: tìm dòng và kiểm tra nó thuộc giỏ nào

`Optional<CartDetail> findByIdAndCartId(Long id, Long cartId);`

Đọc là: “Tìm dòng có id đúng mã dòng **và** cart.id đúng mã giỏ”.

```sql
SELECT * FROM cart_detail
WHERE id = 5 AND cart_id = 4;
```

Ví dụ khách 7 có giỏ 4, khách 8 có giỏ 8. Người gọi gửi mã dòng 7 trong đường dẫn của khách 7. Dòng 7 tồn tại nhưng thuộc giỏ 8. Truy vấn id=7 AND cart_id=4 không khớp, nên Optional trống. Luồng sửa/xóa sẽ trả 404.

Tại sao không chỉ findById? Vì biết mã một dòng chưa đủ để kết luận dòng thuộc đúng giỏ đang thao tác. Tuy vậy điều kiện này mới kiểm tra **quan hệ giữa dòng và giỏ**. Nó chưa xác minh người gọi API chính là chủ customerId trên URL.

### 10.11. Dòng 13 và vì sao không có thân hàm

Dấu } đóng interface. Ba phương thức chỉ có chữ ký và dấu chấm phẩy, không có khối xử lý tự viết. Spring Data đọc tên phương thức, đối chiếu thuộc tính Entity và tạo cơ chế thực thi truy vấn khi chạy ứng dụng. Vì vậy không thấy câu SELECT trong tệp nhưng vẫn tìm được dữ liệu.

Tên phương thức phải khớp cấu trúc thuộc tính Java. Ở đây CartDetail có cart và service, cả Cart và Service có id. Nếu thay tên thuộc tính mà không sửa Repository cho phù hợp, Spring có thể không tạo được truy vấn.

### 10.12. Câu trả lời ngắn để trình bày tệp này

> CartDetailRepository là lớp giao tiếp với dữ liệu chi tiết giỏ theo cơ chế Spring Data JPA. Nó kế thừa các thao tác lưu, xóa, tìm cơ bản. Em khai báo thêm ba cách tìm: lấy mọi dòng của một giỏ; tìm dịch vụ đã có trong giỏ để cộng dồn; và tìm mã dòng kèm mã giỏ để chỉ sửa hoặc xóa dòng thuộc đúng giỏ.

## 11. Từng luồng xử lý giỏ dịch vụ

Nguồn: [CartController.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/controllers/CartController.java), [CartService.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/services/CartService.java), [CartItemRequest.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/dtos/request/CartItemRequest.java), [CartResponse.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/dtos/response/CartResponse.java), [CartItemResponse.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/dtos/response/CartItemResponse.java).

### 11.1. CartService nhận bốn công cụ

| Repository | Dùng để |
| --- | --- |
| CartRepository | Tìm/lưu cả giỏ |
| CartDetailRepository | Tìm/lưu/xóa các dòng |
| CustomerRepository | Xác minh khách |
| ServiceRepository | Tìm dịch vụ và kiểm tra hoạt động |

Chữ Service có hai nghĩa trong dự án: **Entity Service** là dịch vụ giặt sấy; **nhãn @Service** đánh dấu lớp xử lý nghiệp vụ. Để tránh trùng tên Java, có chỗ code ghi đầy đủ package của Entity Service.

### 11.2. Xem giỏ: getOrCreate

`GET /api/carts/7`:

1. Controller lấy customerId=7.
2. getOrCreate tìm Customer mã 7.
3. Không có khách: ném IllegalArgumentException, Controller GET trả 404.
4. Có khách: tìm Cart bằng findByCustomerId(7).
5. Nếu có Cart, dùng Cart đó.
6. Nếu chưa có, tạo Cart, gắn Customer, khởi tạo danh sách rỗng và save.
7. toResponse đọc dòng giỏ, tính tiền, trả CartResponse.
8. Controller trả 200.

Điểm đặc biệt: GET này có thể **ghi dữ liệu** vì tự tạo giỏ. Khách không cần gọi một API “tạo giỏ” riêng. Giỏ rỗng có items=[] và total=0.

### 11.3. Hàm phụ getCart khác getOrCreate thế nào?

getCart dùng bên trong thêm/sửa/xóa. Nó tìm giỏ trước; không có giỏ mới tìm khách và tạo giỏ. getOrCreate tìm khách trước rồi mới tìm giỏ. getCart trả Entity Cart để tiếp tục xử lý; getOrCreate trả CartResponse đã chuẩn bị gửi ra ngoài.

### 11.4. Thêm dịch vụ: addItem

`POST /api/carts/7/items` với `{ "serviceId": 1, "quantity": 2 }`:

1. Nếu serviceId null hoặc quantity ≤ 0: báo 400. Thông báo “serviceId hợp lệ” ở bước này thực tế mới kiểm tra serviceId không null; việc tồn tại của dịch vụ được kiểm tra ở bước sau.
2. getCart(7): tìm hoặc tạo giỏ.
3. serviceRepository.findById(1): tìm dịch vụ. Không thấy: 400 “Không tìm thấy dịch vụ”.
4. getIsActive=false: 400 “Dịch vụ đang tạm ngưng”.
5. Tìm dòng bằng findByCartIdAndServiceId(mã giỏ,1).
6. Nếu chưa có: tạo dòng, gắn giỏ, gắn dịch vụ, đặt lượng ban đầu 0.
7. Lượng mới = lượng cũ + lượng yêu cầu.
8. save dòng và toResponse để đọc lại toàn giỏ.
9. Controller trả 200 và CartResponse. POST này trả 200 theo code, không phải 201.

```java
detail.setQuantity(detail.getQuantity() + request.getQuantity());
detailRepository.save(detail);
return toResponse(cart);
```

Ví dụ giá minh họa 15.000 đồng/kg: lần đầu thêm 2 kg → 30.000 đồng. Thêm tiếp cùng dịch vụ 1,5 kg → dòng cũ thành 3,5 kg → 52.500 đồng. Không tạo thêm một dòng riêng trong luồng thông thường. Đây cũng là trình tự sheet dòng 56–57.

```mermaid
flowchart TD
    A[Nhận serviceId và quantity] --> B{Đầu vào hợp lệ?}
    B -- Không --> E[Trả lỗi 400]
    B -- Có --> C[Tìm hoặc tạo giỏ]
    C --> D{Dịch vụ tồn tại và hoạt động?}
    D -- Không --> E
    D -- Có --> F{Giỏ đã có dịch vụ này?}
    F -- Có --> G[Lấy dòng cũ]
    F -- Chưa --> H[Tạo dòng có lượng ban đầu 0]
    G --> I[Cộng lượng yêu cầu]
    H --> I
    I --> J[Lưu dòng]
    J --> K[Tính lại giỏ và trả 200]
```

### 11.5. Sửa lượng: updateItem

`PUT /api/carts/7/items/5` với `{ "quantity": 4 }`:

1. quantity ≤ 0: báo 400.
2. Tìm hoặc tạo giỏ của khách.
3. Tìm dòng id=5 và cart.id đúng giỏ của khách.
4. Không có: Service trả null, Controller trả 404.
5. Có: setQuantity(4), save, tính lại giỏ, trả 200.

**POST thêm là cộng dồn. PUT sửa là thay thế.** Đang có 3,5 kg, PUT quantity=4 sẽ thành 4 kg, không thành 7,5 kg. Giá minh họa 15.000/kg → 60.000 đồng.

Luồng sửa hiện chỉ dùng quantity trong Request. Nó không đổi dịch vụ theo serviceId và không kiểm tra lại isActive của dịch vụ. Gửi quantity=0 là lỗi, không phải yêu cầu xóa dòng. Muốn xóa dùng DELETE.

### 11.6. Xóa một dòng: removeItem

`DELETE /api/carts/7/items/5`:

1. getCart lấy hoặc tạo giỏ.
2. findByIdAndCartId kiểm tra dòng có thuộc đúng giỏ.
3. Không có: return false → Controller trả 404.
4. Có: delete(detail), return true → Controller trả 204.

Dòng bị xóa, dịch vụ trong danh mục vẫn còn, khách vẫn còn, cả giỏ vẫn còn. Vì 204 không có JSON nên giao diện muốn cập nhật tổng tiền cần tự tính theo kết quả hợp lệ hoặc gọi GET để lấy lại giỏ.

### 11.7. Xóa toàn bộ: clear

`DELETE /api/carts/7/items` có câu code ngắn:

```java
detailRepository.deleteAll(
    detailRepository.findByCartId(getCart(customerId).getId())
);
```

Đọc từ trong ra ngoài:

1. getCart(customerId): tìm/lấy giỏ của khách.
2. getId(): lấy mã giỏ.
3. findByCartId: lấy mọi dòng của giỏ đó.
4. deleteAll: xóa các dòng tìm được.

Giỏ rỗng thì danh sách xóa rỗng; Controller vẫn trả 204. Đây là làm trống giỏ, không xóa Entity Cart. Nếu khách có thật mà chưa có giỏ, hàm getCart có thể tạo giỏ rỗng rồi xóa danh sách rỗng.

### 11.8. Tạo phản hồi và tính tiền: toResponse

1. Tạo CartResponse.
2. Đặt id bằng mã Cart, customerId bằng mã Customer.
3. Đặt biến total ban đầu bằng 0.
4. findByCartId lấy danh sách dòng.
5. Với mỗi dòng, lấy dịch vụ, tên, đơn vị, giá hiện tại và lượng.
6. subtotal = quantity × giá dịch vụ.
7. Cộng subtotal vào total; thêm item vào danh sách phản hồi.
8. Đặt total cuối cùng và trả về.

Ví dụ phản hồi minh họa:

```json
{
  "id": 4,
  "customerId": 7,
  "items": [
    {
      "id": 5,
      "serviceId": 1,
      "serviceName": "Giặt sấy",
      "unit": "KG",
      "unitPrice": 15000,
      "quantity": 4,
      "subtotal": 60000
    }
  ],
  "total": 60000
}
```

`items[].id` là detailId dùng khi sửa/xóa. `items[].serviceId` là mã dịch vụ dùng khi thêm. `id` ngoài cùng là mã giỏ.

Nếu có hai dòng: 2 kg × 15.000 + 1 chăn × 50.000 = 80.000 đồng. total trong giỏ hiện chỉ cộng các dòng dịch vụ; chưa có phí giao nhận hoặc giảm giá. Giỏ dùng giá hiện tại, nên giá danh mục thay đổi có thể làm tạm tính giỏ thay đổi ở lần xem sau.

### 11.9. Bảng phản hồi và các trường hợp dễ nhầm

| Tình huống | Hành vi đọc từ code |
| --- | --- |
| GET giỏ khách không có thật | 404 do Controller GET bắt IllegalArgumentException |
| POST thêm cho khách không có thật | 400 do Controller POST bắt IllegalArgumentException |
| PUT sửa cho khách không có thật | 400 do Controller PUT bắt IllegalArgumentException |
| PUT dòng không thuộc giỏ | 404 |
| DELETE dòng không thuộc giỏ, khách hợp lệ | 404 |
| DELETE tất cả của khách hợp lệ, giỏ rỗng | 204 |
| DELETE dòng/tất cả cho khách không tồn tại | getCart có thể ném IllegalArgumentException; hai Controller DELETE không bắt loại lỗi này, chưa có ánh xạ chung cho nó, nên không được khẳng định luôn trả 404 và có thể thành 500 |

Đây là lý do phải đọc từng Controller, không suy từ một mã lỗi chung cho mọi API.


## 12. Báo cáo và thống kê

Code: [ReportController.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/controllers/ReportController.java), [ReportService.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/services/ReportService.java), [ReportSummaryResponse.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/dtos/response/ReportSummaryResponse.java). Sheet có nội dung tại dòng 69, 70, 77, 78.

### 12.1. Báo cáo giống việc tổng kết sổ cuối tháng

Bộ phận quản lý muốn biết: đã nhận bao nhiêu đơn, bao nhiêu đơn hoàn thành, có bao nhiêu khách, đã thu bao nhiêu tiền, dịch vụ nào được dùng nhiều và shipper đã hoàn thành bao nhiêu lượt. Không thể dùng một loại ngày và một công thức cho mọi chỉ tiêu.

```http
GET /api/reports/summary?from=2026-10-01&to=2026-10-31
```

Controller đọc from và to thành LocalDate rồi gọi summary. Không truyền from thì lấy ngày đầu tháng hiện tại. Không truyền to thì lấy ngày hiện tại. Hai giá trị mặc định được áp dụng độc lập, nên nếu chỉ truyền một đầu mốc vẫn phải kiểm tra khoảng sau khi áp dụng mặc định. Ngày hiện tại là ngày theo đồng hồ/múi giờ môi trường máy chủ.

### 12.2. Bước 1: kiểm tra và tạo khoảng ngày

Nếu to trước from: IllegalArgumentException → Controller trả 400. Sai định dạng như from=khong-phai-ngay: Spring không chuyển được sang LocalDate, thường trả 400 trước khi chạy Service.

```java
LocalDateTime startAt = start.atStartOfDay();
LocalDateTime endAt = end.plusDays(1).atStartOfDay();
```

Ví dụ muốn tính tháng 10: startAt là 01/10 lúc 00:00, endAt là 01/11 lúc 00:00. Hàm isWithin nhận giá trị nếu **không null, lớn hơn hoặc bằng startAt, nhỏ hơn endAt**.

| Thời điểm | Có thuộc tháng 10? |
| --- | --- |
| 30/09 23:59 | Không |
| 01/10 00:00 | Có |
| 31/10 23:59:59 | Có |
| 01/11 00:00 | Không |
| null | Không |

Lấy mốc đầu ngày hôm sau và dùng dấu nhỏ hơn giúp bao hết ngày cuối, không bỏ mất dữ liệu buổi tối.

### 12.3. Bước 2: chọn đơn theo ngày tiếp nhận

Code đọc các Order rồi lọc theo receivedDate. Đây là ngày cửa hàng tiếp nhận đồ. Đơn online chưa được tiếp nhận có receivedDate=null không nằm trong kỳ báo cáo đơn hàng.

- totalOrders = số đơn đã chọn.
- completedOrders = số đơn trong tập đó hiện có trạng thái COMPLETED.
- ordersByStatus = số đơn theo trạng thái hiện tại trong tập đó.

Vì completedOrders dùng trạng thái hiện tại của đơn được nhận trong kỳ, nó **không phải** đếm mọi đơn có ngày hoàn thành trong kỳ. Một đơn nhận tháng 9 và hoàn thành tháng 10 không được đưa vào totalOrders của tháng 10 theo cách lọc này.

### 12.4. Bước 3: đếm khách

- totalCustomers: customerRepository.count(), số khách toàn hệ thống.
- activeCustomers: đọc khách và đếm những người có active=true.

Hai chỉ tiêu này là trạng thái tại lúc gọi API, không lọc theo ngày đăng ký trong from/to. Đổi khoảng báo cáo không có nghĩa số khách sẽ đổi tương ứng.

### 12.5. Bước 4: tính doanh thu từ tiền thanh toán thành công

```java
paymentRepository.findAll().stream()
    .filter(payment -> payment.getStatus() == PaymentStatus.SUCCESS)
    .filter(payment -> isWithin(payment.getPaymentDate(), startAt, endAt))
    .mapToDouble(Payment::getAmount)
    .sum();
```

Đọc từng bước: lấy các thanh toán → giữ SUCCESS → giữ paymentDate trong kỳ → lấy amount → cộng lại.

Doanh thu theo code = tổng Payment.amount của thanh toán SUCCESS trong kỳ thanh toán. Không cộng Order.totalPrice. Một đơn lớn nhưng chưa có thanh toán thành công không tự làm tăng revenue.

Ví dụ minh họa:

| Thanh toán | Số tiền | Trạng thái | Ngày | Có cộng tháng 10? |
| --- | --- | --- | --- | --- |
| A | 100.000 | SUCCESS | 05/10 | Có |
| B | 80.000 | Chưa thành công | 06/10 | Không |
| C | 50.000 | SUCCESS | 01/11 | Không |
| D | 20.000 | SUCCESS | null | Không |

Doanh thu ví dụ là 100.000 đồng. Ngày nhận đơn và ngày thanh toán có thể thuộc hai tháng khác nhau. Vì thế doanh thu và tổng đơn không nhất thiết mô tả cùng một tập đơn.

### 12.6. Bước 5: thống kê trạng thái và lượng dịch vụ

Với mỗi đơn trong kỳ:

1. Lấy tên trạng thái. Nếu trạng thái null, dùng UNKNOWN.
2. `merge(status,1L,Long::sum)`: trạng thái chưa có thì đặt 1, đã có thì cộng thêm 1.
3. Nếu đơn CANCELLED, continue để không cộng lượng dịch vụ của đơn đó. Đơn hủy vẫn đã được cộng trong ordersByStatus và totalOrders.
4. Nếu orderDetails null thì xem như danh sách rỗng.
5. Với mỗi chi tiết có Service, cộng quantity theo tên dịch vụ.

Ví dụ hai đơn hợp lệ dùng Giặt sấy 2 kg và 3 kg thì serviceQuantities có Giặt sấy=5. Một đơn hủy có 10 kg không được cộng vào số 5 này.

Code nhóm theo **tên dịch vụ**, không theo mã. Hai dịch vụ khác mã nhưng cùng tên sẽ được cộng chung một nhóm. “Nhiều nhất” hiện tính theo tổng quantity thô; nếu so dịch vụ KG với ITEM thì ý nghĩa là so số lượng trong dữ liệu, chưa quy đổi về cùng đơn vị.

### 12.7. Bước 6: tìm dịch vụ được dùng nhiều nhất

`entrySet().stream().max(Map.Entry.comparingByValue())` nghĩa là đi qua các nhóm dịch vụ và lấy nhóm có tổng lượng lớn nhất. Có kết quả thì đặt mostUsedService và mostUsedServiceQuantity. Không có dịch vụ thì tên giữ null và lượng giữ 0.

Ví dụ dịch vụ A dùng 10 kg, giá thấp; B dùng 2 món, giá cao. Code chọn A do 10 lớn hơn 2, không chọn theo doanh thu. Nếu bằng lượng nhau, code chưa quy định quy tắc ưu tiên nghiệp vụ khi hòa.

### 12.8. Bước 7: tổng hợp lượt shipper

Nguồn dữ liệu là các DeliveryAssignment. Một bản ghi phân công giống một phiếu giao việc lấy/giao cho nhân viên vận chuyển.

1. Bỏ bản ghi không có deliveryStatus=DELIVERED.
2. Bỏ bản ghi deliveredAt ngoài kỳ hoặc null.
3. Bỏ bản ghi chưa có deliveryStaff.
4. Nhóm theo mã nhân viên vận chuyển bằng Map.
5. Nếu nhóm chưa có, tạo ShipperDeliverySummaryResponse với mã và tên.
6. assignmentType=PICKUP: tăng pickedUpOrders.
7. assignmentType=RETURN: tăng deliveredOrders.
8. Trả danh sách các nhóm.

PICKUP là đi lấy đồ từ khách. RETURN là giao trả đồ cho khách. DELIVERED ở đây là trạng thái hoàn tất phiếu giao nhận, không chỉ dùng cho chiều trả đồ.

Ví dụ shipper 4 hoàn thành 2 phiếu PICKUP và 1 phiếu RETURN trong kỳ thì phản hồi có pickedUpOrders=2, deliveredOrders=1. Code tăng theo từng **bản ghi phân công**, chưa khử trùng theo mã Order. Shipper không có bản ghi đạt điều kiện thì không tự xuất hiện với hai số 0.

### 12.9. Nhớ đúng nguồn và ngày của từng chỉ tiêu

| Trường phản hồi | Nguồn/cách tính | Mốc ngày |
| --- | --- | --- |
| from, to | Khoảng sau khi áp dụng mặc định | Ngày bắt đầu/kết thúc |
| totalOrders | Đếm Order | receivedDate |
| completedOrders | Order trong tập trên đang COMPLETED | receivedDate |
| ordersByStatus | Đếm trạng thái các Order trong tập | receivedDate |
| totalCustomers | Đếm mọi Customer | Không lọc kỳ |
| activeCustomers | Customer có active=true | Không lọc kỳ |
| revenue | Cộng Payment.amount có SUCCESS | paymentDate |
| serviceQuantities | Cộng lượng OrderDetail, bỏ đơn hủy | receivedDate của Order |
| mostUsedService | Nhóm dịch vụ có lượng lớn nhất | Kế thừa tập serviceQuantities |
| shipperDeliverySummaries | Đếm phiếu phân công hoàn tất theo nhân viên | deliveredAt |

Hiện ReportService đọc findAll rồi lọc trong Java, không phải các truy vấn SQL tổng hợp đã tối ưu cho khối lượng lớn. Quy tắc nghiệp vụ cần hiểu theo bảng trên; khi dữ liệu nhiều có thể cần chuyển lọc và tổng hợp về database.

## 13. Đối chiếu từng ca trong sheet Thanh

Nguồn: [Test_API_GiatSay_KKKT.xlsx](./Test_API_GiatSay_KKKT.xlsx), sheet Thanh. Các ca có ngày kiểm thử lịch sử 25/10/2026. Tài liệu này không chạy lại các ca đó. Các dòng trống không được tính thành chức năng đã kiểm thử.

Cột B là tên use case, C là phương thức, D là URL, E mô tả tình huống, F là body, G ghi kết quả thực tế lịch sử, H là ngày kiểm thử, I là ghi chú. G là lịch sử chạy, không phải định nghĩa bất biến của code. Các id như khách 7, giỏ 4, dòng 5 phụ thuộc dữ liệu sau khi tạo. Khi kiểm thử lại phải lấy id thực trả về, không mặc định luôn ra các số cũ.

Bảng dưới gom các dòng thực sự có nội dung. “Điểm giải thích” giúp bạn nói được vì sao kết quả xảy ra.


| Dòng sheet | Nhóm | Thao tác và tình huống | Điểm giải thích theo code |
| --- | --- | --- | --- |
| 7 | Đăng ký tài khoản | GET /api/auth — Kiểm tra nhóm API xác thực đang hoạt động | Chỉ kiểm tra nhóm API, không đăng nhập. |
| 8 | Đăng ký tài khoản | POST /api/auth/register — Đăng ký khách hàng mới với đầy đủ dữ liệu | Tạo Customer, không trả password; hiện còn bắt buộc điện thoại duy nhất. |
| 9 | Đăng ký tài khoản | POST /api/auth/register — Đăng ký trùng email | existsByEmailIgnoreCase phát hiện trùng. |
| 10 | Đăng ký tài khoản | POST /api/auth/register — Đăng ký thiếu email bắt buộc | require kiểm tra email trước. |
| 13 | Quản lý thông tin cá nhân | GET /api/users — Lấy danh sách tất cả tài khoản | Đọc mọi User và chuyển sang DTO. |
| 14 | Quản lý thông tin cá nhân | GET /api/users/7 — Xem hồ sơ tài khoản vừa đăng ký | Có User thì 200. |
| 15 | Quản lý thông tin cá nhân | PUT /api/users/7/profile — Cập nhật tên, số điện thoại, ngày sinh và mật khẩu | Chỉ thay các trường được hỗ trợ và có giá trị thích hợp. |
| 17 | Quản lý thông tin cá nhân | GET /api/users/99999999 — Xem hồ sơ không tồn tại | Không có User → null → 404. |
| 18 | Quản lý khách hàng | GET /api/customers — Lấy tất cả khách hàng | findAll khi thiếu keyword, không tự lọc active. |
| 19 | Quản lý khách hàng | POST /api/customers — Nhân viên thêm khách hàng mới | validateNew, copy, save; phản hồi 201. |
| 20 | Quản lý khách hàng | POST /api/customers — Thêm khách hàng thiếu mật khẩu bắt buộc | Thiếu mật khẩu bị chặn trước khi lưu. |
| 23 | Quản lý khách hàng | PUT /api/customers/8 — Cập nhật khách hàng | Tìm khách, kiểm tra trường mới, copy rồi save. |
| 24 | Quản lý khách hàng | PUT /api/customers/8 — Cập nhật sang email đã được tài khoản khác sử dụng | Kiểm tra email mới có bị người khác dùng. |
| 25 | Quản lý khách hàng | PUT /api/customers/99999999 — Cập nhật khách hàng không tồn tại | Không tìm thấy khách nên 404. |
| 26 | Quản lý khách hàng | GET /api/customers/7/addresses — Lấy danh sách địa chỉ của khách vừa đăng ký | Khách hợp lệ chưa có địa chỉ → danh sách rỗng. |
| 28 | Quản lý khách hàng | POST /api/customers/7/addresses — Thêm địa chỉ mặc định thuộc khu vực giao nhận | Kiểm tra địa chỉ và khu vực, bỏ mặc định cũ nếu cần. |
| 29 | Quản lý khách hàng | GET /api/customers/7/addresses — Kiểm tra địa chỉ vừa thêm xuất hiện trong danh sách | Đọc lại các địa chỉ theo customerId. |
| 30 | Quản lý khách hàng | POST /api/customers/7/addresses — Thêm địa chỉ trống | isBlank phát hiện chuỗi toàn dấu cách. |
| 31 | Quản lý khách hàng | POST /api/customers/7/addresses — Thêm địa chỉ với khu vực giao nhận không tồn tại | Không tìm thấy khu vực → 400. |
| 34 | Quản lý khách hàng | DELETE /api/customers/8/addresses/5 — Xóa địa chỉ không thuộc khách hàng trên URL | Tìm đồng thời addressId và customerId; sai chủ → 404. |
| 35 | Quản lý khách hàng | DELETE /api/customers/7/addresses/5 — Xóa đúng địa chỉ của khách hàng | Xóa bản ghi địa chỉ → 204. |
| 36 | Quản lý khách hàng | DELETE /api/customers/7/addresses/5 — Xóa lại địa chỉ đã xóa | Bản ghi đã mất → 404. |
| 37 | Quản lý khách hàng | DELETE /api/customers/8 — Ngưng hoạt động mềm khách hàng | Đổi active=false, không xóa khách. |
| 38 | Quản lý khách hàng | GET /api/customers/8 — Kiểm tra khách vẫn còn dữ liệu nhưng active=false | Khách còn tồn tại nên GET vẫn trả 200. |
| 39 | Quản lý khách hàng | DELETE /api/customers/99999999 — Ngưng hoạt động khách hàng không tồn tại | Không tìm được khách để deactivate → 404. |
| 40 | Tra cứu khách hàng | GET /api/customers?keyword=0909000025 — Tìm khách theo số điện thoại | Tìm số điện thoại chứa keyword. |
| 41 | Tra cứu khách hàng | GET /api/customers/7 — Xem chi tiết khách hàng | Đọc một Customer và chuyển DTO. |
| 42 | Quản lý nhân viên | GET /api/employees — Lấy tất cả nhân viên | Lấy danh sách Employee. |
| 43 | Quản lý nhân viên | POST /api/employees — Tạo nhân viên mới với vai trò STAFF | Tạo Employee, gắn vai trò và trạng thái. |
| 44 | Quản lý nhân viên | POST /api/employees — Tạo nhân viên thiếu mật khẩu | Thiếu mật khẩu → validateNew báo 400. |
| 45 | Quản lý nhân viên | POST /api/employees — Tạo nhân viên với roleId không tồn tại | Role sai chỉ được xét sau các kiểm tra trùng; body lịch sử dùng lại số điện thoại của dòng 43, nên hiện có thể báo trùng số trước. Muốn kiểm tra riêng role phải dùng số mới. |
| 46 | Quản lý nhân viên | POST /api/employees — Tạo nhân viên trùng email | Email trùng được kiểm tra trước khi tạo. |
| 47 | Quản lý nhân viên | PUT /api/employees/9 — Cập nhật tên, trạng thái, ca và vai trò nhân viên | Cập nhật trường được gửi và tìm Role mới. |
| 48 | Quản lý nhân viên | PUT /api/employees/9 — Cập nhật nhân viên với enum trạng thái không hợp lệ | Enum sai có thể bị Spring từ chối trước Service. |
| 49 | Quản lý nhân viên | DELETE /api/employees/9 — Chuyển nhân viên sang INACTIVE | Đặt active=false, workStatus=INACTIVE. |
| 50 | Quản lý nhân viên | GET /api/employees/9 — Kiểm tra nhân viên active=false và workStatus=INACTIVE | Bản ghi vẫn còn nên đọc lại được. |
| 51 | Quản lý nhân viên | DELETE /api/employees/99999999 — Ngưng hoạt động nhân viên không tồn tại | Không có Employee → 404. |
| 52 | Tra cứu nhân viên | GET /api/employees?keyword=ship — Tìm nhân viên theo email/tên/số điện thoại | Tìm tên/email/điện thoại chứa từ khóa. |
| 53 | Tra cứu nhân viên | GET /api/employees/4 — Xem chi tiết nhân viên giao hàng mẫu | Đọc nhân viên theo mã. |
| 54 | Tra cứu nhân viên | GET /api/employees?keyword=thanh.employee.20261025-1792908461459%40kkkt.vn — Tìm nhân viên vừa tạo theo email | %40 là ký tự @ được mã hóa trong URL. |
| 55 | Quản lý giỏ dịch vụ | GET /api/carts/7 — Xem giỏ; tự tạo giỏ rỗng cho khách chưa có | getOrCreate tạo giỏ khi khách có thật chưa có giỏ. |
| 56 | Quản lý giỏ dịch vụ | POST /api/carts/7/items — Thêm dịch vụ đang hoạt động vào giỏ | Tạo dòng mới và cộng lượng vào 0. |
| 57 | Quản lý giỏ dịch vụ | POST /api/carts/7/items — Thêm lại cùng dịch vụ để kiểm tra cộng dồn số lượng | Tìm dòng cũ bằng giỏ + dịch vụ rồi cộng thêm 1.5. |
| 58 | Quản lý giỏ dịch vụ | POST /api/carts/7/items — Thêm dịch vụ đang tạm ngưng | isActive=false → 400. |
| 59 | Quản lý giỏ dịch vụ | POST /api/carts/7/items — Thêm dịch vụ với số lượng bằng 0 | quantity ≤ 0 → 400. |
| 60 | Quản lý giỏ dịch vụ | POST /api/carts/7/items — Thêm dịch vụ không tồn tại | Dịch vụ không có → 400. |
| 61 | Quản lý giỏ dịch vụ | PUT /api/carts/7/items/5 — Cập nhật số lượng dòng giỏ | Tìm dòng đúng giỏ, thay lượng bằng 4. |
| 62 | Quản lý giỏ dịch vụ | PUT /api/carts/7/items/99999999 — Cập nhật dòng không thuộc giỏ | Không tìm được dòng với cặp id + cartId → 404. |
| 63 | Quản lý giỏ dịch vụ | PUT /api/carts/7/items/5 — Cập nhật số lượng bằng 0 | Sửa quantity=0 bị chặn, không tự xóa. |
| 64 | Quản lý giỏ dịch vụ | DELETE /api/carts/7/items/99999999 — Xóa dòng không thuộc giỏ | Không có dòng đúng giỏ → false → 404. |
| 65 | Quản lý giỏ dịch vụ | DELETE /api/carts/7/items/5 — Xóa một dòng khỏi giỏ | Xóa một CartDetail, giữ Cart. |
| 66 | Quản lý giỏ dịch vụ | DELETE /api/carts/7/items — Xóa toàn bộ giỏ khi giỏ đang rỗng | Xóa danh sách rỗng vẫn 204. |
| 67 | Quản lý giỏ dịch vụ | GET /api/carts/7 — Kiểm tra giỏ rỗng sau khi xóa | Không còn dòng → items rỗng, total=0. |
| 68 | Quản lý giỏ dịch vụ | GET /api/carts/99999999 — Xem giỏ của khách hàng không tồn tại | GET giỏ khách không có → Controller trả 404. |
| 69 | Báo cáo và thống kê | GET /api/reports/summary?from=2026-10-01&to=2026-10-31 — Báo cáo tháng 10/2026 | Code có tính báo cáo; G và I trong sheet đang trống, chưa có bằng chứng chạy đạt từ dòng này. |
| 70 | Báo cáo và thống kê | GET /api/reports/summary — Báo cáo mặc định từ đầu tháng đến ngày hiện tại | Mặc định đầu tháng đến hôm nay; G và I trong sheet đang trống. |
| 77 | Báo cáo và thống kê | GET /api/reports/summary?from=2026-10-31&to=2026-10-01 — Khoảng ngày không hợp lệ: to trước from | end.isBefore(start) → 400. |
| 78 | Báo cáo và thống kê | GET /api/reports/summary?from=khong-phai-ngay&to=2026-10-31 — Tham số from sai định dạng ngày | Ngày sai định dạng bị lỗi chuyển tham số → 400. |


## 14. Điều đã có và điều chưa được code bảo đảm

Phần này giúp trình bày đúng phiên bản hiện tại. Nguồn đối chiếu là các Service/Controller đã dẫn ở trên và [Nghiệp vụ và chức năng](./requirements/NghiepVu_ChucNang.md). Không nên nói một yêu cầu đã hoàn thành chỉ vì tài liệu nghiệp vụ có mô tả nó.

### 14.1. Mật khẩu và quyền người gọi

AccountService, CustomerService và EmployeeService hiện gán password trực tiếp từ Request qua setPassword. Trong các luồng này chưa thấy bước băm bằng PasswordEncoder. Không trả mật khẩu trong Response là điều đã có; băm mật khẩu khi lưu là việc khác.

Các Controller phần Thanh đang nhận id từ URL và gọi Service. Chưa thấy kiểm tra người gọi đang đăng nhập là ai hoặc có quyền quản lý hay không trong các luồng đó. Việc lưu roleId cho nhân viên chưa phải cơ chế phân quyền. Ví dụ findByIdAndCartId ngăn lấy dòng sai giỏ trong một yêu cầu, nhưng nếu không có xác thực thì chưa bảo đảm người gọi không tự thay customerId của URL.

### 14.2. Đăng ký chưa gắn hồ sơ cũ theo điện thoại

Nghiệp vụ mong muốn khách từng gửi đồ tại quầy đăng ký bằng số cũ sẽ thấy các đơn trước. Code register hiện kiểm tra số điện thoại duy nhất; số đã dùng thì báo lỗi, chưa có nhánh gắn tài khoản vào hồ sơ cũ. Luồng tạo Customer quản lý cũng đang yêu cầu email và mật khẩu, trong khi hồ sơ khách vãng lai theo nghiệp vụ có thể chỉ cần tên và điện thoại.

### 14.3. Liên hệ giỏ và đặt hàng

Nghiệp vụ đặt hàng mô tả xác nhận từ giỏ rồi làm trống giỏ. Nhưng [OrderService.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/services/OrderService.java) hiện tạo đơn từ danh sách request.items, không đọc CartRepository/CartDetailRepository và không gọi clear giỏ. Vì thế không khẳng định gọi API tạo đơn sẽ tự chuyển toàn bộ giỏ và tự xóa giỏ.

Phần giỏ của Thanh quản lý lựa chọn dự kiến. Khi tạo đơn, OrderDetail lưu unitPrice tại lúc đặt trong code hiện tại. CartDetail không lưu unitPrice nên giỏ lấy giá hiện tại. Đây là hai cơ chế khác nhau có lý do: giỏ là dự kiến, đơn cần giữ giá đã ghi nhận.

### 14.4. Quy tắc một giỏ và một dòng cho mỗi dịch vụ

Cart mô hình hóa một khách–một giỏ qua OneToOne. Hàm getCart tìm giỏ trước khi tạo. Hàm addItem tìm cặp giỏ–dịch vụ trước khi thêm. Các bước này đáp ứng cách dùng tuần tự thông thường.

Tuy nhiên CartDetail đang đọc không khai báo unique constraint cho cặp cart/service. Không nên khẳng định code chắc chắn chống được hai yêu cầu thêm đồng thời tạo hai dòng trùng. Muốn kết luận mức bảo đảm database phải kiểm tra ràng buộc thực tế và thiết kế đồng thời, không chỉ nhìn tên Repository.

### 14.5. Kiểm tra dữ liệu có giới hạn cụ thể

- Điện thoại: hiện kiểm tra bắt buộc, trim và duy nhất. Chưa thấy kiểm tra định dạng số Việt Nam trong những hàm này.
- Email: kiểm tra không rỗng lúc tạo và trùng không phân biệt hoa/thường. Không nên nói đã có kiểm tra đầy đủ mọi định dạng email chỉ từ hai điều kiện đó.
- Mật khẩu: kiểm tra không rỗng lúc tạo. Chưa thấy quy tắc độ mạnh trong các phương thức đang đọc.
- Quantity: kiểm tra > 0; chưa chặn số lượng thập phân khi dịch vụ tính theo món trong CartService.
- Giá tiền: hiện dùng double; code không có chính sách làm tròn tiền trong toResponse giỏ.
- Update giỏ: chưa kiểm tra lại dịch vụ tạm ngưng.
- Khách active=false: CartService chưa có bước chặn riêng.
- Địa chỉ: Controller có xem, thêm, xóa; chưa có sửa địa chỉ. Xóa mặc định chưa tự chọn địa chỉ thay thế.

Các ý này là giới hạn quan sát được, không phải những thay đổi đã được thực hiện trong lần viết tài liệu.

### 14.6. Kết quả sheet có thể khác sau khi code thay đổi

Dòng 45 muốn thử roleId không tồn tại nhưng dùng lại số điện thoại đã tạo ở dòng 43. EmployeeService hiện kiểm tra trùng điện thoại trước khi tra role, nên chạy tuần tự có thể báo trùng điện thoại trước. Muốn cô lập ca role phải dùng email và số điện thoại mới.

Dòng 69–70 có mô tả API báo cáo nhưng cột G/I đang trống. Các dòng 71–76 không có tình huống API. Không có cơ sở nói những dòng đó đều đã đạt.

Một số tài liệu dự án có ghi kết quả build/test trước đây. Tài liệu hiện tại chỉ đối chiếu source, không nhận kết quả lịch sử làm kết quả kiểm thử mới và không thay đổi code nghiệp vụ.

## 15. Kịch bản trình bày và câu hỏi thường gặp

### 15.1. Trình bày phần Thanh theo một câu chuyện

**Bước 1 — Ai dùng hệ thống?** Khách đăng ký tạo Customer, nhân viên được tạo qua chức năng quản lý nhân viên. Hai loại đều kế thừa thông tin User.

**Bước 2 — Hồ sơ và địa chỉ.** Khách có thể xem/sửa những trường được API hỗ trợ. Địa chỉ gắn với khu vực giao nhận đang phục vụ, thêm địa chỉ mặc định sẽ bỏ mặc định cũ.

**Bước 3 — Chọn dịch vụ.** Giỏ được tìm hoặc tạo theo khách. Mỗi lần thêm, code kiểm tra dịch vụ và lượng. Nếu dịch vụ đã có thì cộng dồn. Sửa lượng là thay thế. Xóa chỉ loại dòng khỏi giỏ.

**Bước 4 — Các phần liên quan tiếp tục xử lý.** Đơn hàng và thanh toán thuộc những luồng khác. Code tạo đơn hiện nhận danh sách dịch vụ trong Request, chưa tự lấy và làm trống giỏ.

**Bước 5 — Quản lý tổng hợp.** Báo cáo đọc đơn, khách, thanh toán và giao nhận. Mỗi chỉ tiêu được lọc bằng đúng mốc ngày của nó.

### 15.2. Một lượt minh họa để bạn tự kể lại

Các mã và giá dưới đây là minh họa, phải thay bằng dữ liệu thật khi gọi API.

| Lượt | Yêu cầu | Kết quả muốn quan sát | Vì sao |
| --- | --- | --- | --- |
| 1 | Đăng ký email/số mới | 201, nhận customerId | Hồ sơ hợp lệ được lưu |
| 2 | GET giỏ theo customerId | 200, giỏ rỗng | Khách chưa có giỏ thì tạo |
| 3 | POST dịch vụ 1, lượng 2 | Một dòng lượng 2 | Chưa có nên tạo dòng |
| 4 | POST lại dịch vụ 1, lượng 1.5 | Vẫn dòng đó, lượng 3.5 | Tìm cặp giỏ/dịch vụ rồi cộng |
| 5 | PUT đúng detailId, lượng 4 | Dòng thành 4 | Sửa là thay thế |
| 6 | PUT detailId không thuộc giỏ | 404 | Điều kiện mã dòng và mã giỏ không khớp |
| 7 | DELETE đúng detailId | 204 | Xóa dòng |
| 8 | GET lại giỏ | items rỗng, total=0 | Cart vẫn còn nhưng không còn dòng |

Khi trình bày 3 → 4 → 5, hãy nói rõ phép tính: 2 + 1,5 = 3,5; rồi cập nhật thành 4. Đây là ví dụ ngắn chứng minh bạn hiểu khác biệt giữa thêm và sửa.

### 15.3. Các câu hỏi thường gặp

**Vì sao Repository ngắn mà làm được nhiều việc?** Vì JpaRepository đã cung cấp thao tác chung. Spring Data tạo truy vấn cho các phương thức theo tên. Nghiệp vụ chi tiết nằm trong Service.

**Vì sao không tính tiền ở Repository?** Repository lo truy cập dữ liệu. CartService phối hợp các dữ liệu, áp dụng quy tắc rồi tạo phản hồi. Tách vậy giúp nhìn rõ lỗi ở khâu nào.

**Cart và CartDetail khác nhau thế nào?** Cart giống cả tờ phiếu chọn dịch vụ của một khách. CartDetail là từng dòng trên tờ phiếu.

**customerId, cartId, detailId, serviceId có giống nhau không?** Không. Chúng chỉ lần lượt khách, cả giỏ, một dòng giỏ và dịch vụ trong danh mục. Có thể tình cờ bằng số nhưng không thể dùng thay nhau.

**Tại sao vừa có findByCartIdAndServiceId vừa có findByIdAndCartId?** Thêm dịch vụ cần biết dịch vụ đã nằm trong giỏ chưa. Sửa/xóa cần xác minh mã dòng nằm trong đúng giỏ. Hai câu hỏi khác nhau nên điều kiện tìm khác nhau.

**Vì sao xóa khách rồi vẫn tìm thấy?** DELETE khách gọi deactivate đổi active=false. Không xóa vật lý nên hồ sơ và các liên hệ cũ vẫn còn.

**Vì sao giỏ không có cột total?** toResponse tính tổng từ các dòng và giá hiện tại mỗi lần tạo phản hồi. Không cần lưu thêm total trong Entity Cart hiện tại.

**Giá hiển thị có phải tiền đã thu không?** Không. Giỏ là tạm tính. Tiền đã thu trong báo cáo dựa trên Payment SUCCESS.

**Có giỏ thì đã có đơn chưa?** Chưa. Cart và Order là hai đối tượng riêng. Code tạo đơn hiện chưa tự lấy giỏ.

**Vì sao totalOrders có thể tăng mà revenue không tăng?** Có đơn được tiếp nhận nhưng chưa có thanh toán SUCCESS trong kỳ.

**Vì sao revenue có thể tăng dù đơn được nhận ngoài kỳ?** Thanh toán được tính theo paymentDate, không theo receivedDate.

**GET giỏ có thể tạo dữ liệu không?** Có trong thiết kế hiện tại vì gọi getOrCreate.

**Có Optional thì chắc chắn không bao giờ lỗi không?** Không. Optional mô tả có/không một kết quả. Lỗi kết nối, dữ liệu trùng ngoài mong đợi hay ánh xạ sai vẫn có thể xảy ra.

**save xong có cần tự ghi SQL không?** Trong các luồng này không. JPA thực hiện lưu dựa trên Entity và giao dịch. SQL chính xác phụ thuộc cấu hình, ánh xạ và trạng thái đối tượng.

### 15.4. Thứ tự đọc code nếu mới bắt đầu

1. Đọc một Controller để thấy URL và Service được gọi.
2. Đọc Request để biết người dùng phải gửi gì.
3. Đọc phương thức Service tương ứng, theo từng câu if và từng bước tìm dữ liệu.
4. Đọc Repository để biết tìm theo điều kiện nào.
5. Đọc Entity để hiểu các thuộc tính và quan hệ.
6. Đọc toResponse và DTO phản hồi để hiểu dữ liệu gửi ra.
7. Quay lại Controller để xác định mã HTTP thành công/lỗi.
8. Đối chiếu tình huống trong sheet, tự diễn giải vì sao ra kết quả đó.

Với phần giỏ, nên bắt đầu bằng thao tác POST thêm, vì nó thể hiện đủ kiểm tra, tìm giỏ, tìm dịch vụ, gộp dòng, lưu và tính tiền.

## 16. Phụ lục code và bản đồ file

Các đường dẫn dưới đây dẫn tới source gốc. Các bản trích có số dòng giúp đối chiếu dễ hơn; số đứng trước dấu | là số dòng trong tệp tại lúc đọc, không phải cú pháp Java. Bản trích không tự cập nhật khi source thay đổi.


### controllers/AuthController.java

Nguồn: [AuthController.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/controllers/AuthController.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.controllers;
  2 | 
  3 | import org.springframework.http.HttpStatus;
  4 | import org.springframework.http.ResponseEntity;
  5 | import org.springframework.web.bind.annotation.*;
  6 | import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.RegisterRequest;
  7 | import vn.edu.iuh.tiemgiatsaykkkt.services.AccountService;
  8 | 
  9 | import java.util.Map;
 10 | 
 11 | @RestController
 12 | @RequestMapping("/api/auth")
 13 | public class AuthController {
 14 |     private final AccountService service;
 15 |     public AuthController(AccountService service) { this.service = service; }
 16 | 
 17 |     // GET /api/auth: kiểm tra nhóm API xác thực đang hoạt động
 18 |     @GetMapping
 19 |     public ResponseEntity<?> status() {
 20 |         return ResponseEntity.ok(Map.of(
 21 |                 "message", "Auth API is running",
 22 |                 "registerEndpoint", "/api/auth/register"
 23 |         ));
 24 |     }
 25 | 
 26 |     @PostMapping("/register")
 27 |     public ResponseEntity<?> register(@RequestBody RegisterRequest request) {
 28 |         try { return ResponseEntity.status(HttpStatus.CREATED).body(service.register(request)); }
 29 |         catch (IllegalArgumentException e) { return ResponseEntity.badRequest().body(e.getMessage()); }
 30 |     }
 31 | }
```


### controllers/ProfileController.java

Nguồn: [ProfileController.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/controllers/ProfileController.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.controllers;
  2 | 
  3 | import org.springframework.http.ResponseEntity;
  4 | import org.springframework.web.bind.annotation.*;
  5 | import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.ProfileUpdateRequest;
  6 | import vn.edu.iuh.tiemgiatsaykkkt.services.AccountService;
  7 | 
  8 | @RestController
  9 | @RequestMapping("/api/users")
 10 | public class ProfileController {
 11 |     private final AccountService service;
 12 |     public ProfileController(AccountService service) { this.service = service; }
 13 | 
 14 |     // GET /api/users: lấy danh sách tất cả tài khoản
 15 |     @GetMapping
 16 |     public ResponseEntity<?> getAll() {
 17 |         return ResponseEntity.ok(service.findAll());
 18 |     }
 19 | 
 20 |     @GetMapping("/{id}")
 21 |     public ResponseEntity<?> get(@PathVariable Long id) { var result = service.findById(id); return result == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(result); }
 22 | 
 23 |     @PutMapping("/{id}/profile")
 24 |     public ResponseEntity<?> update(@PathVariable Long id, @RequestBody ProfileUpdateRequest request) {
 25 |         try {
 26 |             var result = service.updateProfile(id, request);
 27 |             return result == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(result);
 28 |         } catch (IllegalArgumentException e) {
 29 |             return ResponseEntity.badRequest().body(e.getMessage());
 30 |         }
 31 |     }
 32 | }
```


### controllers/CustomerController.java

Nguồn: [CustomerController.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/controllers/CustomerController.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.controllers;
  2 | 
  3 | import org.springframework.http.HttpStatus;
  4 | import org.springframework.http.ResponseEntity;
  5 | import org.springframework.web.bind.annotation.*;
  6 | import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.AddressRequest;
  7 | import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.CustomerRequest;
  8 | import vn.edu.iuh.tiemgiatsaykkkt.services.CustomerService;
  9 | 
 10 | @RestController
 11 | @RequestMapping("/api/customers")
 12 | public class CustomerController {
 13 |     private final CustomerService service;
 14 |     public CustomerController(CustomerService service) { this.service = service; }
 15 | 
 16 |     @GetMapping public Object getAll(@RequestParam(required = false) String keyword) { return service.findAll(keyword); }
 17 |     @GetMapping("/{id}") public ResponseEntity<?> get(@PathVariable Long id) { var result = service.findById(id); return result == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(result); }
 18 |     @PostMapping public ResponseEntity<?> create(@RequestBody CustomerRequest request) { try { return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request)); } catch (IllegalArgumentException e) { return ResponseEntity.badRequest().body(e.getMessage()); } }
 19 |     @PutMapping("/{id}") public ResponseEntity<?> update(@PathVariable Long id, @RequestBody CustomerRequest request) { try { var result = service.update(id, request); return result == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(result); } catch (IllegalArgumentException e) { return ResponseEntity.badRequest().body(e.getMessage()); } }
 20 |     @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id) { return service.deactivate(id) ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build(); }
 21 |     @GetMapping("/{id}/addresses") public Object addresses(@PathVariable Long id) { return service.addresses(id); }
 22 |     @PostMapping("/{id}/addresses") public ResponseEntity<?> addAddress(@PathVariable Long id, @RequestBody AddressRequest request) { try { return ResponseEntity.status(HttpStatus.CREATED).body(service.addAddress(id, request)); } catch (IllegalArgumentException e) { return ResponseEntity.badRequest().body(e.getMessage()); } }
 23 |     @DeleteMapping("/{id}/addresses/{addressId}") public ResponseEntity<Void> deleteAddress(@PathVariable Long id, @PathVariable Long addressId) { return service.deleteAddress(id, addressId) ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build(); }
 24 | }
```


### controllers/EmployeeController.java

Nguồn: [EmployeeController.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/controllers/EmployeeController.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.controllers;
  2 | 
  3 | import org.springframework.http.HttpStatus;
  4 | import org.springframework.http.ResponseEntity;
  5 | import org.springframework.web.bind.annotation.*;
  6 | import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.EmployeeRequest;
  7 | import vn.edu.iuh.tiemgiatsaykkkt.services.EmployeeService;
  8 | 
  9 | @RestController
 10 | @RequestMapping("/api/employees")
 11 | public class EmployeeController {
 12 |     private final EmployeeService service;
 13 |     public EmployeeController(EmployeeService service) { this.service = service; }
 14 |     @GetMapping public Object getAll(@RequestParam(required = false) String keyword) { return service.findAll(keyword); }
 15 |     @GetMapping("/{id}") public ResponseEntity<?> get(@PathVariable Long id) { var result = service.findById(id); return result == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(result); }
 16 |     @PostMapping public ResponseEntity<?> create(@RequestBody EmployeeRequest request) { try { return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request)); } catch (IllegalArgumentException e) { return ResponseEntity.badRequest().body(e.getMessage()); } }
 17 |     @PutMapping("/{id}") public ResponseEntity<?> update(@PathVariable Long id, @RequestBody EmployeeRequest request) { try { var result = service.update(id, request); return result == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(result); } catch (IllegalArgumentException e) { return ResponseEntity.badRequest().body(e.getMessage()); } }
 18 |     @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id) { return service.deactivate(id) ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build(); }
 19 | }
```


### controllers/CartController.java

Nguồn: [CartController.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/controllers/CartController.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.controllers;
  2 | 
  3 | import org.springframework.http.ResponseEntity;
  4 | import org.springframework.web.bind.annotation.*;
  5 | import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.CartItemRequest;
  6 | import vn.edu.iuh.tiemgiatsaykkkt.services.CartService;
  7 | 
  8 | @RestController
  9 | @RequestMapping("/api/carts")
 10 | public class CartController {
 11 |     private final CartService service;
 12 |     public CartController(CartService service) { this.service = service; }
 13 |     @GetMapping("/{customerId}") public ResponseEntity<?> get(@PathVariable Long customerId) { try { return ResponseEntity.ok(service.getOrCreate(customerId)); } catch (IllegalArgumentException e) { return ResponseEntity.notFound().build(); } }
 14 |     @PostMapping("/{customerId}/items") public ResponseEntity<?> add(@PathVariable Long customerId, @RequestBody CartItemRequest request) { try { return ResponseEntity.ok(service.addItem(customerId, request)); } catch (IllegalArgumentException e) { return ResponseEntity.badRequest().body(e.getMessage()); } }
 15 |     @PutMapping("/{customerId}/items/{detailId}") public ResponseEntity<?> update(@PathVariable Long customerId, @PathVariable Long detailId, @RequestBody CartItemRequest request) { try { var result = service.updateItem(customerId, detailId, request); return result == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(result); } catch (IllegalArgumentException e) { return ResponseEntity.badRequest().body(e.getMessage()); } }
 16 |     @DeleteMapping("/{customerId}/items/{detailId}") public ResponseEntity<Void> remove(@PathVariable Long customerId, @PathVariable Long detailId) { return service.removeItem(customerId, detailId) ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build(); }
 17 |     @DeleteMapping("/{customerId}/items") public ResponseEntity<Void> clear(@PathVariable Long customerId) { service.clear(customerId); return ResponseEntity.noContent().build(); }
 18 | }
```


### controllers/ReportController.java

Nguồn: [ReportController.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/controllers/ReportController.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.controllers;
  2 | 
  3 | import org.springframework.http.ResponseEntity;
  4 | import org.springframework.web.bind.annotation.*;
  5 | import vn.edu.iuh.tiemgiatsaykkkt.services.ReportService;
  6 | import java.time.LocalDate;
  7 | 
  8 | @RestController
  9 | @RequestMapping("/api/reports")
 10 | public class ReportController {
 11 |     private final ReportService service;
 12 |     public ReportController(ReportService service) { this.service = service; }
 13 |     @GetMapping("/summary")
 14 |     public ResponseEntity<?> summary(@RequestParam(required = false) LocalDate from, @RequestParam(required = false) LocalDate to) {
 15 |         try { return ResponseEntity.ok(service.summary(from, to)); } catch (IllegalArgumentException e) { return ResponseEntity.badRequest().body(e.getMessage()); }
 16 |     }
 17 | }
```


### controllers/ApiExceptionHandler.java

Nguồn: [ApiExceptionHandler.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/controllers/ApiExceptionHandler.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.controllers;
  2 | 
  3 | import org.springframework.http.ResponseEntity;
  4 | import org.springframework.web.bind.annotation.ExceptionHandler;
  5 | import org.springframework.web.bind.annotation.RestControllerAdvice;
  6 | import vn.edu.iuh.tiemgiatsaykkkt.exceptions.ResourceNotFoundException;
  7 | 
  8 | import java.util.Map;
  9 | 
 10 | @RestControllerAdvice
 11 | public class ApiExceptionHandler {
 12 |     @ExceptionHandler(ResourceNotFoundException.class)
 13 |     public ResponseEntity<Map<String, String>> handleNotFound(ResourceNotFoundException exception) {
 14 |         return ResponseEntity.status(404).body(Map.of("message", exception.getMessage()));
 15 |     }
 16 | }
```


### services/AccountService.java

Nguồn: [AccountService.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/services/AccountService.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.services;
  2 | 
  3 | import org.springframework.stereotype.Service;
  4 | import org.springframework.transaction.annotation.Transactional;
  5 | import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.ProfileUpdateRequest;
  6 | import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.RegisterRequest;
  7 | import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.AccountResponse;
  8 | import vn.edu.iuh.tiemgiatsaykkkt.entities.User;
  9 | import vn.edu.iuh.tiemgiatsaykkkt.entities.Customer;
 10 | import vn.edu.iuh.tiemgiatsaykkkt.repositories.CustomerRepository;
 11 | import vn.edu.iuh.tiemgiatsaykkkt.repositories.UserRepository;
 12 | 
 13 | import java.util.List;
 14 | 
 15 | @Service
 16 | public class AccountService {
 17 |     private final UserRepository userRepository;
 18 |     private final CustomerRepository customerRepository;
 19 | 
 20 |     public AccountService(UserRepository userRepository, CustomerRepository customerRepository) {
 21 |         this.userRepository = userRepository;
 22 |         this.customerRepository = customerRepository;
 23 |     }
 24 | 
 25 |     @Transactional
 26 |     public AccountResponse register(RegisterRequest request) {
 27 |         require(request.getEmail(), "Email");
 28 |         require(request.getPassword(), "Mật khẩu");
 29 |         require(request.getName(), "Họ tên");
 30 |         if (userRepository.existsByEmailIgnoreCase(request.getEmail().trim())) {
 31 |             throw new IllegalArgumentException("Email đã được sử dụng");
 32 |         }
 33 |         String phoneNumber = validatePhoneNumber(request.getPhoneNumber(), null);
 34 |         Customer user = new Customer();
 35 |         user.setEmail(request.getEmail().trim());
 36 |         user.setPassword(request.getPassword());
 37 |         user.setName(request.getName().trim());
 38 |         user.setPhoneNumber(phoneNumber);
 39 |         user.setDateOfBirth(request.getDateOfBirth());
 40 |         user.setActive(true);
 41 |         return toResponse(customerRepository.save(user));
 42 |     }
 43 | 
 44 |     @Transactional(readOnly = true)
 45 |     public AccountResponse findById(Long id) {
 46 |         return userRepository.findById(id).map(this::toResponse).orElse(null);
 47 |     }
 48 | 
 49 |     @Transactional(readOnly = true)
 50 |     public List<AccountResponse> findAll() {
 51 |         return userRepository.findAll().stream().map(this::toResponse).toList();
 52 |     }
 53 | 
 54 |     @Transactional
 55 |     public AccountResponse updateProfile(Long id, ProfileUpdateRequest request) {
 56 |         User user = userRepository.findById(id).orElse(null);
 57 |         if (user == null) return null;
 58 |         if (request.getPassword() != null && !request.getPassword().isBlank()) {
 59 |             user.setPassword(request.getPassword());
 60 |         }
 61 |         if (request.getName() != null && !request.getName().isBlank()) user.setName(request.getName().trim());
 62 |         if (request.getPhoneNumber() != null) {
 63 |             user.setPhoneNumber(validatePhoneNumber(request.getPhoneNumber(), id));
 64 |         }
 65 |         if (request.getDateOfBirth() != null) user.setDateOfBirth(request.getDateOfBirth());
 66 |         return toResponse(userRepository.save(user));
 67 |     }
 68 | 
 69 |     public AccountResponse toResponse(User user) {
 70 |         AccountResponse response = new AccountResponse();
 71 |         response.setId(user.getId());
 72 |         response.setEmail(user.getEmail());
 73 |         response.setPhoneNumber(user.getPhoneNumber());
 74 |         response.setName(user.getName());
 75 |         response.setDateOfBirth(user.getDateOfBirth());
 76 |         response.setActive(user.getActive());
 77 |         response.setAccountType(user.getClass().getSimpleName().toUpperCase());
 78 |         return response;
 79 |     }
 80 | 
 81 |     private void require(String value, String field) {
 82 |         if (value == null || value.isBlank()) throw new IllegalArgumentException(field + " không được để trống");
 83 |     }
 84 | 
 85 |     private String validatePhoneNumber(String phoneNumber, Long currentUserId) {
 86 |         require(phoneNumber, "Số điện thoại");
 87 |         String normalized = phoneNumber.trim();
 88 |         boolean alreadyUsed = currentUserId == null
 89 |                 ? userRepository.existsByPhoneNumber(normalized)
 90 |                 : userRepository.existsByPhoneNumberAndIdNot(normalized, currentUserId);
 91 |         if (alreadyUsed) throw new IllegalArgumentException("Số điện thoại đã được sử dụng");
 92 |         return normalized;
 93 |     }
 94 | }
```


### services/CustomerService.java

Nguồn: [CustomerService.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/services/CustomerService.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.services;
  2 | 
  3 | import org.springframework.stereotype.Service;
  4 | import org.springframework.transaction.annotation.Transactional;
  5 | import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.AddressRequest;
  6 | import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.CustomerRequest;
  7 | import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.AccountResponse;
  8 | import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.AddressResponse;
  9 | import vn.edu.iuh.tiemgiatsaykkkt.entities.Address;
 10 | import vn.edu.iuh.tiemgiatsaykkkt.entities.Customer;
 11 | import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliveryArea;
 12 | import vn.edu.iuh.tiemgiatsaykkkt.exceptions.ResourceNotFoundException;
 13 | import vn.edu.iuh.tiemgiatsaykkkt.repositories.AddressRepository;
 14 | import vn.edu.iuh.tiemgiatsaykkkt.repositories.CustomerRepository;
 15 | import vn.edu.iuh.tiemgiatsaykkkt.repositories.DeliveryAreaRepository;
 16 | import vn.edu.iuh.tiemgiatsaykkkt.repositories.UserRepository;
 17 | 
 18 | import java.util.List;
 19 | 
 20 | @Service
 21 | public class CustomerService {
 22 |     private final CustomerRepository customerRepository;
 23 |     private final UserRepository userRepository;
 24 |     private final AddressRepository addressRepository;
 25 |     private final DeliveryAreaRepository deliveryAreaRepository;
 26 |     private final AccountService accountService;
 27 | 
 28 |     public CustomerService(CustomerRepository customerRepository, UserRepository userRepository,
 29 |                            AddressRepository addressRepository, DeliveryAreaRepository deliveryAreaRepository,
 30 |                            AccountService accountService) {
 31 |         this.customerRepository = customerRepository;
 32 |         this.userRepository = userRepository;
 33 |         this.addressRepository = addressRepository;
 34 |         this.deliveryAreaRepository = deliveryAreaRepository;
 35 |         this.accountService = accountService;
 36 |     }
 37 | 
 38 |     @Transactional(readOnly = true)
 39 |     public List<AccountResponse> findAll(String keyword) {
 40 |         List<Customer> customers = keyword == null || keyword.isBlank()
 41 |                 ? customerRepository.findAll()
 42 |                 : customerRepository.findByNameContainingIgnoreCaseOrEmailContainingIgnoreCaseOrPhoneNumberContaining(
 43 |                         keyword, keyword, keyword);
 44 |         return customers.stream().map(this::toResponse).toList();
 45 |     }
 46 | 
 47 |     @Transactional(readOnly = true)
 48 |     public AccountResponse findById(Long id) {
 49 |         return customerRepository.findById(id).map(this::toResponse).orElse(null);
 50 |     }
 51 | 
 52 |     @Transactional
 53 |     public AccountResponse create(CustomerRequest request) {
 54 |         validateNew(request.getEmail(), request.getPassword(), request.getName(), request.getPhoneNumber());
 55 |         Customer customer = new Customer();
 56 |         copy(request, customer);
 57 |         customer.setActive(request.getActive() == null || request.getActive());
 58 |         return toResponse(customerRepository.save(customer));
 59 |     }
 60 | 
 61 |     @Transactional
 62 |     public AccountResponse update(Long id, CustomerRequest request) {
 63 |         Customer customer = customerRepository.findById(id).orElse(null);
 64 |         if (customer == null) return null;
 65 |         if (request.getEmail() != null && !request.getEmail().equalsIgnoreCase(customer.getEmail())
 66 |                 && userRepository.existsByEmailIgnoreCase(request.getEmail())) {
 67 |             throw new IllegalArgumentException("Email đã được sử dụng");
 68 |         }
 69 |         if (request.getPhoneNumber() != null) validatePhoneNumber(request.getPhoneNumber(), id);
 70 |         copy(request, customer);
 71 |         if (request.getActive() != null) customer.setActive(request.getActive());
 72 |         return toResponse(customerRepository.save(customer));
 73 |     }
 74 | 
 75 |     @Transactional
 76 |     public boolean deactivate(Long id) {
 77 |         Customer customer = customerRepository.findById(id).orElse(null);
 78 |         if (customer == null) return false;
 79 |         customer.setActive(false);
 80 |         customerRepository.save(customer);
 81 |         return true;
 82 |     }
 83 | 
 84 |     @Transactional(readOnly = true)
 85 |     public List<AddressResponse> addresses(Long customerId) {
 86 |         ensureCustomer(customerId);
 87 |         return addressRepository.findByCustomerId(customerId).stream().map(this::toAddressResponse).toList();
 88 |     }
 89 | 
 90 |     @Transactional
 91 |     public AddressResponse addAddress(Long customerId, AddressRequest request) {
 92 |         Customer customer = ensureCustomer(customerId);
 93 |         if (request.getAddress() == null || request.getAddress().isBlank())
 94 |             throw new IllegalArgumentException("Địa chỉ không được để trống");
 95 |         Address address = new Address();
 96 |         address.setCustomer(customer);
 97 |         address.setAddress(request.getAddress().trim());
 98 |         address.setIsDefault(Boolean.TRUE.equals(request.getIsDefault()));
 99 |         if (request.getDeliveryAreaId() == null)
100 |             throw new IllegalArgumentException("Phường giao nhận là bắt buộc");
101 |         DeliveryArea area = deliveryAreaRepository.findById(request.getDeliveryAreaId())
102 |                 .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy khu vực giao nhận"));
103 |         if (!area.getIsActive())
104 |             throw new IllegalArgumentException("Khu vực " + area.getName() + " đang tạm ngưng phục vụ");
105 |         address.setDeliveryArea(area);
106 |         if (address.getIsDefault()) clearDefault(customerId);
107 |         return toAddressResponse(addressRepository.save(address));
108 |     }
109 | 
110 |     @Transactional
111 |     public boolean deleteAddress(Long customerId, Long addressId) {
112 |         Address address = addressRepository.findByIdAndCustomerId(addressId, customerId).orElse(null);
113 |         if (address == null) return false;
114 |         addressRepository.delete(address);
115 |         return true;
116 |     }
117 | 
118 |     private Customer ensureCustomer(Long id) {
119 |         return customerRepository.findById(id)
120 |                 .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy khách hàng id = " + id));
121 |     }
122 | 
123 |     private void clearDefault(Long customerId) {
124 |         addressRepository.findByCustomerId(customerId).forEach(a -> { a.setIsDefault(false); addressRepository.save(a); });
125 |     }
126 | 
127 |     private void validateNew(String email, String password, String name, String phoneNumber) {
128 |         if (email == null || email.isBlank() || password == null || password.isBlank() || name == null || name.isBlank())
129 |             throw new IllegalArgumentException("Email, mật khẩu và họ tên là bắt buộc");
130 |         if (userRepository.existsByEmailIgnoreCase(email.trim())) throw new IllegalArgumentException("Email đã được sử dụng");
131 |         validatePhoneNumber(phoneNumber, null);
132 |     }
133 | 
134 |     private void copy(CustomerRequest request, Customer customer) {
135 |         if (request.getEmail() != null) customer.setEmail(request.getEmail().trim());
136 |         if (request.getPassword() != null && !request.getPassword().isBlank()) customer.setPassword(request.getPassword());
137 |         if (request.getName() != null) customer.setName(request.getName().trim());
138 |         if (request.getPhoneNumber() != null) customer.setPhoneNumber(request.getPhoneNumber().trim());
139 |         if (request.getDateOfBirth() != null) customer.setDateOfBirth(request.getDateOfBirth());
140 |     }
141 | 
142 |     private AccountResponse toResponse(Customer customer) {
143 |         AccountResponse response = accountService.toResponse(customer);
144 |         response.setAccountType("CUSTOMER");
145 |         return response;
146 |     }
147 | 
148 |     private AddressResponse toAddressResponse(Address address) {
149 |         AddressResponse response = new AddressResponse();
150 |         response.setId(address.getId()); response.setAddress(address.getAddress()); response.setIsDefault(address.getIsDefault());
151 |         if (address.getDeliveryArea() != null) {
152 |             response.setDeliveryAreaId(address.getDeliveryArea().getId());
153 |             response.setDeliveryAreaName(address.getDeliveryArea().getName());
154 |         }
155 |         return response;
156 |     }
157 | 
158 |     private void validatePhoneNumber(String phoneNumber, Long currentUserId) {
159 |         if (phoneNumber == null || phoneNumber.isBlank())
160 |             throw new IllegalArgumentException("Số điện thoại là bắt buộc");
161 |         String normalized = phoneNumber.trim();
162 |         boolean alreadyUsed = currentUserId == null
163 |                 ? userRepository.existsByPhoneNumber(normalized)
164 |                 : userRepository.existsByPhoneNumberAndIdNot(normalized, currentUserId);
165 |         if (alreadyUsed) throw new IllegalArgumentException("Số điện thoại đã được sử dụng");
166 |     }
167 | }
```


### services/EmployeeService.java

Nguồn: [EmployeeService.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/services/EmployeeService.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.services;
  2 | 
  3 | import org.springframework.stereotype.Service;
  4 | import org.springframework.transaction.annotation.Transactional;
  5 | import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.EmployeeRequest;
  6 | import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.AccountResponse;
  7 | import vn.edu.iuh.tiemgiatsaykkkt.entities.Employee;
  8 | import vn.edu.iuh.tiemgiatsaykkkt.entities.Role;
  9 | import vn.edu.iuh.tiemgiatsaykkkt.repositories.EmployeeRepository;
 10 | import vn.edu.iuh.tiemgiatsaykkkt.repositories.RoleRepository;
 11 | import vn.edu.iuh.tiemgiatsaykkkt.repositories.UserRepository;
 12 | import vn.edu.iuh.tiemgiatsaykkkt.enums.WorkStatus;
 13 | 
 14 | import java.util.List;
 15 | 
 16 | @Service
 17 | public class EmployeeService {
 18 |     private final EmployeeRepository employeeRepository;
 19 |     private final UserRepository userRepository;
 20 |     private final RoleRepository roleRepository;
 21 |     private final AccountService accountService;
 22 | 
 23 |     public EmployeeService(EmployeeRepository employeeRepository, UserRepository userRepository,
 24 |                            RoleRepository roleRepository, AccountService accountService) {
 25 |         this.employeeRepository = employeeRepository; this.userRepository = userRepository;
 26 |         this.roleRepository = roleRepository; this.accountService = accountService;
 27 |     }
 28 | 
 29 |     @Transactional(readOnly = true)
 30 |     public List<AccountResponse> findAll(String keyword) {
 31 |         List<Employee> employees = keyword == null || keyword.isBlank() ? employeeRepository.findAll()
 32 |                 : employeeRepository.findByNameContainingIgnoreCaseOrEmailContainingIgnoreCaseOrPhoneNumberContaining(keyword, keyword, keyword);
 33 |         return employees.stream().map(this::toResponse).toList();
 34 |     }
 35 | 
 36 |     @Transactional(readOnly = true)
 37 |     public AccountResponse findById(Long id) { return employeeRepository.findById(id).map(this::toResponse).orElse(null); }
 38 | 
 39 |     @Transactional
 40 |     public AccountResponse create(EmployeeRequest request) {
 41 |         validateNew(request);
 42 |         Employee employee = new Employee(); copy(request, employee);
 43 |         employee.setActive(request.getActive() == null || request.getActive());
 44 |         employee.setWorkStatus(request.getWorkStatus() == null ? WorkStatus.PROBATION : request.getWorkStatus());
 45 |         employee.setRole(role(request.getRoleId()));
 46 |         return toResponse(employeeRepository.save(employee));
 47 |     }
 48 | 
 49 |     @Transactional
 50 |     public AccountResponse update(Long id, EmployeeRequest request) {
 51 |         Employee employee = employeeRepository.findById(id).orElse(null); if (employee == null) return null;
 52 |         if (request.getEmail() != null && !request.getEmail().equalsIgnoreCase(employee.getEmail()) && userRepository.existsByEmailIgnoreCase(request.getEmail()))
 53 |             throw new IllegalArgumentException("Email đã được sử dụng");
 54 |         if (request.getPhoneNumber() != null) validatePhoneNumber(request.getPhoneNumber(), id);
 55 |         copy(request, employee);
 56 |         if (request.getActive() != null) employee.setActive(request.getActive());
 57 |         if (request.getWorkStatus() != null) employee.setWorkStatus(request.getWorkStatus());
 58 |         if (request.getRoleId() != null) employee.setRole(role(request.getRoleId()));
 59 |         return toResponse(employeeRepository.save(employee));
 60 |     }
 61 | 
 62 |     @Transactional
 63 |     public boolean deactivate(Long id) {
 64 |         Employee employee = employeeRepository.findById(id).orElse(null); if (employee == null) return false;
 65 |         employee.setActive(false); employee.setWorkStatus(WorkStatus.INACTIVE); employeeRepository.save(employee); return true;
 66 |     }
 67 | 
 68 |     private void validateNew(EmployeeRequest request) {
 69 |         if (request.getEmail() == null || request.getEmail().isBlank() || request.getPassword() == null || request.getPassword().isBlank() || request.getName() == null || request.getName().isBlank())
 70 |             throw new IllegalArgumentException("Email, mật khẩu và họ tên là bắt buộc");
 71 |         if (userRepository.existsByEmailIgnoreCase(request.getEmail().trim())) throw new IllegalArgumentException("Email đã được sử dụng");
 72 |         validatePhoneNumber(request.getPhoneNumber(), null);
 73 |     }
 74 | 
 75 |     private Role role(Long roleId) {
 76 |         if (roleId == null) return null;
 77 |         return roleRepository.findById(roleId).orElseThrow(() -> new IllegalArgumentException("Không tìm thấy vai trò id = " + roleId));
 78 |     }
 79 | 
 80 |     private void copy(EmployeeRequest request, Employee employee) {
 81 |         if (request.getEmail() != null) employee.setEmail(request.getEmail().trim());
 82 |         if (request.getPassword() != null && !request.getPassword().isBlank()) employee.setPassword(request.getPassword());
 83 |         if (request.getName() != null) employee.setName(request.getName().trim());
 84 |         if (request.getPhoneNumber() != null) employee.setPhoneNumber(request.getPhoneNumber().trim());
 85 |         if (request.getDateOfBirth() != null) employee.setDateOfBirth(request.getDateOfBirth());
 86 |         if (request.getJoinDate() != null) employee.setJoinDate(request.getJoinDate());
 87 |         if (request.getAddress() != null) employee.setAddress(request.getAddress());
 88 |         if (request.getShift() != null) employee.setShift(request.getShift());
 89 |     }
 90 | 
 91 |     private AccountResponse toResponse(Employee employee) {
 92 |         AccountResponse response = accountService.toResponse(employee);
 93 |         response.setAccountType("EMPLOYEE"); response.setJoinDate(employee.getJoinDate()); response.setAddress(employee.getAddress());
 94 |         response.setWorkStatus(employee.getWorkStatus()); response.setShift(employee.getShift());
 95 |         if (employee.getRole() != null) { response.setRoleId(employee.getRole().getId()); response.setRoleName(employee.getRole().getName()); }
 96 |         return response;
 97 |     }
 98 | 
 99 |     private void validatePhoneNumber(String phoneNumber, Long currentUserId) {
100 |         if (phoneNumber == null || phoneNumber.isBlank())
101 |             throw new IllegalArgumentException("Số điện thoại là bắt buộc");
102 |         String normalized = phoneNumber.trim();
103 |         boolean alreadyUsed = currentUserId == null
104 |                 ? userRepository.existsByPhoneNumber(normalized)
105 |                 : userRepository.existsByPhoneNumberAndIdNot(normalized, currentUserId);
106 |         if (alreadyUsed) throw new IllegalArgumentException("Số điện thoại đã được sử dụng");
107 |     }
108 | }
```


### services/CartService.java

Nguồn: [CartService.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/services/CartService.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.services;
  2 | 
  3 | import org.springframework.stereotype.Service;
  4 | import org.springframework.transaction.annotation.Transactional;
  5 | import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.CartItemRequest;
  6 | import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.CartItemResponse;
  7 | import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.CartResponse;
  8 | import vn.edu.iuh.tiemgiatsaykkkt.entities.Cart;
  9 | import vn.edu.iuh.tiemgiatsaykkkt.entities.CartDetail;
 10 | import vn.edu.iuh.tiemgiatsaykkkt.entities.Customer;
 11 | import vn.edu.iuh.tiemgiatsaykkkt.repositories.CartDetailRepository;
 12 | import vn.edu.iuh.tiemgiatsaykkkt.repositories.CartRepository;
 13 | import vn.edu.iuh.tiemgiatsaykkkt.repositories.CustomerRepository;
 14 | import vn.edu.iuh.tiemgiatsaykkkt.repositories.ServiceRepository;
 15 | 
 16 | import java.util.ArrayList;
 17 | 
 18 | @Service
 19 | public class CartService {
 20 |     private final CartRepository cartRepository;
 21 |     private final CartDetailRepository detailRepository;
 22 |     private final CustomerRepository customerRepository;
 23 |     private final ServiceRepository serviceRepository;
 24 | 
 25 |     public CartService(CartRepository cartRepository, CartDetailRepository detailRepository,
 26 |                        CustomerRepository customerRepository, ServiceRepository serviceRepository) {
 27 |         this.cartRepository = cartRepository; this.detailRepository = detailRepository;
 28 |         this.customerRepository = customerRepository; this.serviceRepository = serviceRepository;
 29 |     }
 30 | 
 31 |     @Transactional
 32 |     public CartResponse getOrCreate(Long customerId) {
 33 |         Customer customer = customerRepository.findById(customerId)
 34 |                 .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy khách hàng id = " + customerId));
 35 |         Cart cart = cartRepository.findByCustomerId(customerId).orElseGet(() -> {
 36 |             Cart created = new Cart(); created.setCustomer(customer); created.setCartDetails(new ArrayList<>()); return cartRepository.save(created);
 37 |         });
 38 |         return toResponse(cart);
 39 |     }
 40 | 
 41 |     @Transactional
 42 |     public CartResponse addItem(Long customerId, CartItemRequest request) {
 43 |         if (request.getServiceId() == null || request.getQuantity() <= 0) throw new IllegalArgumentException("serviceId hợp lệ và quantity phải lớn hơn 0");
 44 |         Cart cart = getCart(customerId);
 45 |         vn.edu.iuh.tiemgiatsaykkkt.entities.Service service = serviceRepository.findById(request.getServiceId()).orElseThrow(() -> new IllegalArgumentException("Không tìm thấy dịch vụ"));
 46 |         if (!service.getIsActive()) throw new IllegalArgumentException("Dịch vụ đang tạm ngưng");
 47 |         CartDetail detail = detailRepository.findByCartIdAndServiceId(cart.getId(), service.getId()).orElseGet(() -> {
 48 |             CartDetail created = new CartDetail(); created.setCart(cart); created.setService(service); created.setQuantity(0); return created;
 49 |         });
 50 |         detail.setQuantity(detail.getQuantity() + request.getQuantity()); detailRepository.save(detail);
 51 |         return toResponse(cart);
 52 |     }
 53 | 
 54 |     @Transactional
 55 |     public CartResponse updateItem(Long customerId, Long detailId, CartItemRequest request) {
 56 |         if (request.getQuantity() <= 0) throw new IllegalArgumentException("quantity phải lớn hơn 0");
 57 |         Cart cart = getCart(customerId);
 58 |         CartDetail detail = detailRepository.findByIdAndCartId(detailId, cart.getId()).orElse(null);
 59 |         if (detail == null) return null;
 60 |         detail.setQuantity(request.getQuantity()); detailRepository.save(detail); return toResponse(cart);
 61 |     }
 62 | 
 63 |     @Transactional
 64 |     public boolean removeItem(Long customerId, Long detailId) {
 65 |         Cart cart = getCart(customerId);
 66 |         CartDetail detail = detailRepository.findByIdAndCartId(detailId, cart.getId()).orElse(null);
 67 |         if (detail == null) return false; detailRepository.delete(detail); return true;
 68 |     }
 69 | 
 70 |     @Transactional
 71 |     public void clear(Long customerId) { detailRepository.deleteAll(detailRepository.findByCartId(getCart(customerId).getId())); }
 72 | 
 73 |     private Cart getCart(Long customerId) {
 74 |         return cartRepository.findByCustomerId(customerId).orElseGet(() -> {
 75 |             Customer customer = customerRepository.findById(customerId).orElseThrow(() -> new IllegalArgumentException("Không tìm thấy khách hàng id = " + customerId));
 76 |             Cart cart = new Cart(); cart.setCustomer(customer); cart.setCartDetails(new ArrayList<>()); return cartRepository.save(cart);
 77 |         });
 78 |     }
 79 | 
 80 |     private CartResponse toResponse(Cart cart) {
 81 |         CartResponse response = new CartResponse(); response.setId(cart.getId()); response.setCustomerId(cart.getCustomer().getId());
 82 |         double total = 0;
 83 |         for (CartDetail detail : detailRepository.findByCartId(cart.getId())) {
 84 |             vn.edu.iuh.tiemgiatsaykkkt.entities.Service service = detail.getService(); CartItemResponse item = new CartItemResponse();
 85 |             item.setId(detail.getId()); item.setServiceId(service.getId()); item.setServiceName(service.getName()); item.setUnit(service.getUnit());
 86 |             item.setUnitPrice(service.getPrice()); item.setQuantity(detail.getQuantity()); item.setSubtotal(detail.getQuantity() * service.getPrice());
 87 |             total += item.getSubtotal(); response.getItems().add(item);
 88 |         }
 89 |         response.setTotal(total); return response;
 90 |     }
 91 | }
```


### services/ReportService.java

Nguồn: [ReportService.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/services/ReportService.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.services;
  2 | 
  3 | import org.springframework.stereotype.Service;
  4 | import org.springframework.transaction.annotation.Transactional;
  5 | import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ReportSummaryResponse;
  6 | import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ShipperDeliverySummaryResponse;
  7 | import vn.edu.iuh.tiemgiatsaykkkt.entities.DeliveryAssignment;
  8 | import vn.edu.iuh.tiemgiatsaykkkt.entities.Order;
  9 | import vn.edu.iuh.tiemgiatsaykkkt.entities.OrderDetail;
 10 | import vn.edu.iuh.tiemgiatsaykkkt.entities.Payment;
 11 | import vn.edu.iuh.tiemgiatsaykkkt.enums.DeliveryStatus;
 12 | import vn.edu.iuh.tiemgiatsaykkkt.enums.OrderStatus;
 13 | import vn.edu.iuh.tiemgiatsaykkkt.enums.PaymentStatus;
 14 | import vn.edu.iuh.tiemgiatsaykkkt.repositories.CustomerRepository;
 15 | import vn.edu.iuh.tiemgiatsaykkkt.repositories.DeliveryAssignmentRepository;
 16 | import vn.edu.iuh.tiemgiatsaykkkt.repositories.OrderRepository;
 17 | import vn.edu.iuh.tiemgiatsaykkkt.repositories.PaymentRepository;
 18 | 
 19 | import java.time.LocalDate;
 20 | import java.time.LocalDateTime;
 21 | import java.util.LinkedHashMap;
 22 | import java.util.List;
 23 | import java.util.Map;
 24 | 
 25 | @Service
 26 | public class ReportService {
 27 |     private final OrderRepository orderRepository;
 28 |     private final CustomerRepository customerRepository;
 29 |     private final PaymentRepository paymentRepository;
 30 |     private final DeliveryAssignmentRepository deliveryAssignmentRepository;
 31 | 
 32 |     public ReportService(OrderRepository orderRepository,
 33 |                          CustomerRepository customerRepository,
 34 |                          PaymentRepository paymentRepository,
 35 |                          DeliveryAssignmentRepository deliveryAssignmentRepository) {
 36 |         this.orderRepository = orderRepository;
 37 |         this.customerRepository = customerRepository;
 38 |         this.paymentRepository = paymentRepository;
 39 |         this.deliveryAssignmentRepository = deliveryAssignmentRepository;
 40 |     }
 41 | 
 42 |     @Transactional(readOnly = true)
 43 |     public ReportSummaryResponse summary(LocalDate from, LocalDate to) {
 44 |         LocalDate start = from == null ? LocalDate.now().withDayOfMonth(1) : from;
 45 |         LocalDate end = to == null ? LocalDate.now() : to;
 46 |         if (end.isBefore(start)) {
 47 |             throw new IllegalArgumentException("to phải lớn hơn hoặc bằng from");
 48 |         }
 49 | 
 50 |         LocalDateTime startAt = start.atStartOfDay();
 51 |         LocalDateTime endAt = end.plusDays(1).atStartOfDay();
 52 |         List<Order> orders = orderRepository.findAll().stream()
 53 |                 .filter(order -> isWithin(order.getReceivedDate(), startAt, endAt))
 54 |                 .toList();
 55 | 
 56 |         ReportSummaryResponse response = new ReportSummaryResponse();
 57 |         response.setFrom(start);
 58 |         response.setTo(end);
 59 |         response.setTotalOrders(orders.size());
 60 |         response.setCompletedOrders(orders.stream()
 61 |                 .filter(order -> order.getStatus() == OrderStatus.COMPLETED)
 62 |                 .count());
 63 |         response.setTotalCustomers(customerRepository.count());
 64 |         response.setActiveCustomers(customerRepository.findAll().stream()
 65 |                 .filter(customer -> Boolean.TRUE.equals(customer.getActive()))
 66 |                 .count());
 67 | 
 68 |         response.setRevenue(paymentRepository.findAll().stream()
 69 |                 .filter(payment -> payment.getStatus() == PaymentStatus.SUCCESS)
 70 |                 .filter(payment -> isWithin(payment.getPaymentDate(), startAt, endAt))
 71 |                 .mapToDouble(Payment::getAmount)
 72 |                 .sum());
 73 | 
 74 |         for (Order order : orders) {
 75 |             String status = order.getStatus() == null ? "UNKNOWN" : order.getStatus().name();
 76 |             response.getOrdersByStatus().merge(status, 1L, Long::sum);
 77 |             if (order.getStatus() == OrderStatus.CANCELLED) continue;
 78 | 
 79 |             for (OrderDetail detail : order.getOrderDetails() == null
 80 |                     ? List.<OrderDetail>of()
 81 |                     : order.getOrderDetails()) {
 82 |                 if (detail.getService() != null) {
 83 |                     response.getServiceQuantities().merge(
 84 |                             detail.getService().getName(), detail.getQuantity(), Double::sum);
 85 |                 }
 86 |             }
 87 |         }
 88 | 
 89 |         response.getServiceQuantities().entrySet().stream()
 90 |                 .max(Map.Entry.comparingByValue())
 91 |                 .ifPresent(entry -> {
 92 |                     response.setMostUsedService(entry.getKey());
 93 |                     response.setMostUsedServiceQuantity(entry.getValue());
 94 |                 });
 95 | 
 96 |         response.setShipperDeliverySummaries(summarizeShipperDeliveries(startAt, endAt));
 97 |         return response;
 98 |     }
 99 | 
100 |     private List<ShipperDeliverySummaryResponse> summarizeShipperDeliveries(
101 |             LocalDateTime startAt, LocalDateTime endAt) {
102 |         Map<Long, ShipperDeliverySummaryResponse> summaries = new LinkedHashMap<>();
103 |         for (DeliveryAssignment assignment : deliveryAssignmentRepository.findAll()) {
104 |             if (assignment.getDeliveryStatus() != DeliveryStatus.DELIVERED
105 |                     || !isWithin(assignment.getDeliveredAt(), startAt, endAt)
106 |                     || assignment.getDeliveryStaff() == null) {
107 |                 continue;
108 |             }
109 | 
110 |             Long shipperId = assignment.getDeliveryStaff().getId();
111 |             ShipperDeliverySummaryResponse summary = summaries.computeIfAbsent(shipperId, id -> {
112 |                 ShipperDeliverySummaryResponse item = new ShipperDeliverySummaryResponse();
113 |                 item.setShipperId(id);
114 |                 item.setShipperName(assignment.getDeliveryStaff().getName());
115 |                 return item;
116 |             });
117 | 
118 |             if ("PICKUP".equalsIgnoreCase(assignment.getAssignmentType())) {
119 |                 summary.setPickedUpOrders(summary.getPickedUpOrders() + 1);
120 |             } else if ("RETURN".equalsIgnoreCase(assignment.getAssignmentType())) {
121 |                 summary.setDeliveredOrders(summary.getDeliveredOrders() + 1);
122 |             }
123 |         }
124 |         return List.copyOf(summaries.values());
125 |     }
126 | 
127 |     private boolean isWithin(LocalDateTime value, LocalDateTime startAt, LocalDateTime endAt) {
128 |         return value != null && !value.isBefore(startAt) && value.isBefore(endAt);
129 |     }
130 | }
```


### repositories/CartDetailRepository.java

Nguồn: [CartDetailRepository.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/repositories/CartDetailRepository.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.repositories;
  2 | 
  3 | import org.springframework.data.jpa.repository.JpaRepository;
  4 | import vn.edu.iuh.tiemgiatsaykkkt.entities.CartDetail;
  5 | 
  6 | import java.util.List;
  7 | import java.util.Optional;
  8 | 
  9 | public interface CartDetailRepository extends JpaRepository<CartDetail, Long> {
 10 |     List<CartDetail> findByCartId(Long cartId);
 11 |     Optional<CartDetail> findByCartIdAndServiceId(Long cartId, Long serviceId);
 12 |     Optional<CartDetail> findByIdAndCartId(Long id, Long cartId);
 13 | }
```


### repositories/CartRepository.java

Nguồn: [CartRepository.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/repositories/CartRepository.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.repositories;
  2 | 
  3 | import org.springframework.data.jpa.repository.JpaRepository;
  4 | import vn.edu.iuh.tiemgiatsaykkkt.entities.Cart;
  5 | 
  6 | import java.util.Optional;
  7 | 
  8 | public interface CartRepository extends JpaRepository<Cart, Long> {
  9 |     Optional<Cart> findByCustomerId(Long customerId);
 10 | }
```


### repositories/UserRepository.java

Nguồn: [UserRepository.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/repositories/UserRepository.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.repositories;
  2 | 
  3 | import org.springframework.data.jpa.repository.JpaRepository;
  4 | import vn.edu.iuh.tiemgiatsaykkkt.entities.User;
  5 | 
  6 | import java.util.Optional;
  7 | 
  8 | public interface UserRepository extends JpaRepository<User, Long> {
  9 |     Optional<User> findByEmailIgnoreCase(String email);
 10 |     boolean existsByEmailIgnoreCase(String email);
 11 |     boolean existsByPhoneNumber(String phoneNumber);
 12 |     boolean existsByPhoneNumberAndIdNot(String phoneNumber, Long id);
 13 | }
```


### repositories/CustomerRepository.java

Nguồn: [CustomerRepository.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/repositories/CustomerRepository.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.repositories;
  2 | 
  3 | import org.springframework.data.jpa.repository.JpaRepository;
  4 | import org.springframework.stereotype.Repository;
  5 | import vn.edu.iuh.tiemgiatsaykkkt.entities.Customer;
  6 | import java.util.List;
  7 | 
  8 | @Repository
  9 | public interface CustomerRepository extends JpaRepository<Customer, Long> {
 10 |     List<Customer> findByNameContainingIgnoreCaseOrEmailContainingIgnoreCaseOrPhoneNumberContaining(
 11 |             String name, String email, String phoneNumber);
 12 | }
```


### repositories/EmployeeRepository.java

Nguồn: [EmployeeRepository.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/repositories/EmployeeRepository.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.repositories;
  2 | 
  3 | import org.springframework.data.jpa.repository.JpaRepository;
  4 | import org.springframework.stereotype.Repository;
  5 | import vn.edu.iuh.tiemgiatsaykkkt.entities.Employee;
  6 | import java.util.List;
  7 | 
  8 | @Repository
  9 | public interface EmployeeRepository extends JpaRepository<Employee, Long> {
 10 |     List<Employee> findByNameContainingIgnoreCaseOrEmailContainingIgnoreCaseOrPhoneNumberContaining(
 11 |             String name, String email, String phoneNumber);
 12 | }
```


### repositories/AddressRepository.java

Nguồn: [AddressRepository.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/repositories/AddressRepository.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.repositories;
  2 | 
  3 | import org.springframework.data.jpa.repository.JpaRepository;
  4 | import vn.edu.iuh.tiemgiatsaykkkt.entities.Address;
  5 | 
  6 | import java.util.List;
  7 | import java.util.Optional;
  8 | 
  9 | public interface AddressRepository extends JpaRepository<Address, Long> {
 10 |     List<Address> findByCustomerId(Long customerId);
 11 |     Optional<Address> findByIdAndCustomerId(Long id, Long customerId);
 12 | }
```


### entities/User.java

Nguồn: [User.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/entities/User.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.entities;
  2 | 
  3 | import jakarta.persistence.*;
  4 | import java.time.LocalDate;
  5 | 
  6 | @Entity
  7 | @Inheritance(strategy = InheritanceType.JOINED)
  8 | public class User {
  9 |     @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
 10 |     private Long id;
 11 |     private String email;
 12 |     private String password;
 13 |     @Column(nullable = false, unique = true, length = 20)
 14 |     private String phoneNumber;
 15 |     private String name;
 16 |     private LocalDate dateOfBirth;
 17 |     private Boolean active;
 18 | 
 19 |     public User() {
 20 |     }
 21 | 
 22 |     public Long getId() {
 23 |         return id;
 24 |     }
 25 | 
 26 |     public void setId(Long id) {
 27 |         this.id = id;
 28 |     }
 29 | 
 30 |     public String getEmail() {
 31 |         return email;
 32 |     }
 33 | 
 34 |     public void setEmail(String email) {
 35 |         this.email = email;
 36 |     }
 37 | 
 38 |     public String getPassword() {
 39 |         return password;
 40 |     }
 41 | 
 42 |     public void setPassword(String password) {
 43 |         this.password = password;
 44 |     }
 45 | 
 46 |     public String getPhoneNumber() {
 47 |         return phoneNumber;
 48 |     }
 49 | 
 50 |     public void setPhoneNumber(String phoneNumber) {
 51 |         this.phoneNumber = phoneNumber;
 52 |     }
 53 | 
 54 |     public String getName() {
 55 |         return name;
 56 |     }
 57 | 
 58 |     public void setName(String name) {
 59 |         this.name = name;
 60 |     }
 61 | 
 62 |     public LocalDate getDateOfBirth() {
 63 |         return dateOfBirth;
 64 |     }
 65 | 
 66 |     public void setDateOfBirth(LocalDate dateOfBirth) {
 67 |         this.dateOfBirth = dateOfBirth;
 68 |     }
 69 | 
 70 |     public Boolean getActive() {
 71 |         return active;
 72 |     }
 73 | 
 74 |     public void setActive(Boolean active) {
 75 |         this.active = active;
 76 |     }
 77 | }
```


### entities/Customer.java

Nguồn: [Customer.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/entities/Customer.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.entities;
  2 | 
  3 | import jakarta.persistence.*;
  4 | import java.util.List;
  5 | 
  6 | @Entity
  7 | public class Customer extends User {
  8 |     @OneToMany(mappedBy = "customer")
  9 |     private List<Address> addresses;
 10 | 
 11 |     public Customer() {
 12 |     }
 13 | 
 14 |     public List<Address> getAddresses() {
 15 |         return addresses;
 16 |     }
 17 | 
 18 |     public void setAddresses(List<Address> addresses) {
 19 |         this.addresses = addresses;
 20 |     }
 21 | }
```


### entities/Employee.java

Nguồn: [Employee.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/entities/Employee.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.entities;
  2 | 
  3 | import jakarta.persistence.*;
  4 | import vn.edu.iuh.tiemgiatsaykkkt.enums.*;
  5 | import java.time.LocalDate;
  6 | 
  7 | @Entity
  8 | public class Employee extends User {
  9 |     private LocalDate joinDate;
 10 |     private String address;
 11 |     @Enumerated(EnumType.STRING) private WorkStatus workStatus;
 12 |     @Enumerated(EnumType.STRING) private WorkShift shift;
 13 |     @ManyToOne private Role role;
 14 | 
 15 |     public Employee() {
 16 |     }
 17 | 
 18 |     public LocalDate getJoinDate() {
 19 |         return joinDate;
 20 |     }
 21 | 
 22 |     public void setJoinDate(LocalDate joinDate) {
 23 |         this.joinDate = joinDate;
 24 |     }
 25 | 
 26 |     public String getAddress() {
 27 |         return address;
 28 |     }
 29 | 
 30 |     public void setAddress(String address) {
 31 |         this.address = address;
 32 |     }
 33 | 
 34 |     public WorkStatus getWorkStatus() {
 35 |         return workStatus;
 36 |     }
 37 | 
 38 |     public void setWorkStatus(WorkStatus workStatus) {
 39 |         this.workStatus = workStatus;
 40 |     }
 41 | 
 42 |     public WorkShift getShift() {
 43 |         return shift;
 44 |     }
 45 | 
 46 |     public void setShift(WorkShift shift) {
 47 |         this.shift = shift;
 48 |     }
 49 | 
 50 |     public Role getRole() {
 51 |         return role;
 52 |     }
 53 | 
 54 |     public void setRole(Role role) {
 55 |         this.role = role;
 56 |     }
 57 | }
```


### entities/Cart.java

Nguồn: [Cart.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/entities/Cart.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.entities;
  2 | 
  3 | import jakarta.persistence.*;
  4 | import java.util.List;
  5 | 
  6 | // Giỏ dịch vụ: mỗi khách hàng có 1 giỏ
  7 | @Entity
  8 | public class Cart {
  9 |     @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
 10 |     private Long id;
 11 |     @OneToOne @JoinColumn(name = "customer_id") private Customer customer;
 12 |     @OneToMany(mappedBy = "cart") private List<CartDetail> cartDetails;
 13 | 
 14 |     public Cart() {
 15 |     }
 16 | 
 17 |     public Long getId() {
 18 |         return id;
 19 |     }
 20 | 
 21 |     public void setId(Long id) {
 22 |         this.id = id;
 23 |     }
 24 | 
 25 |     public Customer getCustomer() {
 26 |         return customer;
 27 |     }
 28 | 
 29 |     public void setCustomer(Customer customer) {
 30 |         this.customer = customer;
 31 |     }
 32 | 
 33 |     public List<CartDetail> getCartDetails() {
 34 |         return cartDetails;
 35 |     }
 36 | 
 37 |     public void setCartDetails(List<CartDetail> cartDetails) {
 38 |         this.cartDetails = cartDetails;
 39 |     }
 40 | }
```


### entities/CartDetail.java

Nguồn: [CartDetail.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/entities/CartDetail.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.entities;
  2 | 
  3 | import jakarta.persistence.*;
  4 | 
  5 | @Entity
  6 | public class CartDetail {
  7 |     @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
  8 |     private Long id;
  9 |     private double quantity;   // số kg hoặc số món dự kiến
 10 |     @ManyToOne private Cart cart;
 11 |     @ManyToOne private Service service;
 12 | 
 13 |     public CartDetail() {
 14 |     }
 15 | 
 16 |     public Long getId() {
 17 |         return id;
 18 |     }
 19 | 
 20 |     public void setId(Long id) {
 21 |         this.id = id;
 22 |     }
 23 | 
 24 |     public double getQuantity() {
 25 |         return quantity;
 26 |     }
 27 | 
 28 |     public void setQuantity(double quantity) {
 29 |         this.quantity = quantity;
 30 |     }
 31 | 
 32 |     public Cart getCart() {
 33 |         return cart;
 34 |     }
 35 | 
 36 |     public void setCart(Cart cart) {
 37 |         this.cart = cart;
 38 |     }
 39 | 
 40 |     public Service getService() {
 41 |         return service;
 42 |     }
 43 | 
 44 |     public void setService(Service service) {
 45 |         this.service = service;
 46 |     }
 47 | }
```


### dtos/request/RegisterRequest.java

Nguồn: [RegisterRequest.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/dtos/request/RegisterRequest.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;
  2 | 
  3 | import java.time.LocalDate;
  4 | 
  5 | public class RegisterRequest {
  6 |     private String email;
  7 |     private String password;
  8 |     private String phoneNumber;
  9 |     private String name;
 10 |     private LocalDate dateOfBirth;
 11 | 
 12 |     public String getEmail() { return email; }
 13 |     public void setEmail(String email) { this.email = email; }
 14 |     public String getPassword() { return password; }
 15 |     public void setPassword(String password) { this.password = password; }
 16 |     public String getPhoneNumber() { return phoneNumber; }
 17 |     public void setPhoneNumber(String phoneNumber) { this.phoneNumber = phoneNumber; }
 18 |     public String getName() { return name; }
 19 |     public void setName(String name) { this.name = name; }
 20 |     public LocalDate getDateOfBirth() { return dateOfBirth; }
 21 |     public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }
 22 | }
```


### dtos/request/ProfileUpdateRequest.java

Nguồn: [ProfileUpdateRequest.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/dtos/request/ProfileUpdateRequest.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;
  2 | 
  3 | import java.time.LocalDate;
  4 | 
  5 | public class ProfileUpdateRequest {
  6 |     private String password;
  7 |     private String phoneNumber;
  8 |     private String name;
  9 |     private LocalDate dateOfBirth;
 10 | 
 11 |     public String getPassword() { return password; }
 12 |     public void setPassword(String password) { this.password = password; }
 13 |     public String getPhoneNumber() { return phoneNumber; }
 14 |     public void setPhoneNumber(String phoneNumber) { this.phoneNumber = phoneNumber; }
 15 |     public String getName() { return name; }
 16 |     public void setName(String name) { this.name = name; }
 17 |     public LocalDate getDateOfBirth() { return dateOfBirth; }
 18 |     public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }
 19 | }
```


### dtos/request/CustomerRequest.java

Nguồn: [CustomerRequest.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/dtos/request/CustomerRequest.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;
  2 | 
  3 | import java.time.LocalDate;
  4 | 
  5 | public class CustomerRequest {
  6 |     private String email;
  7 |     private String password;
  8 |     private String phoneNumber;
  9 |     private String name;
 10 |     private LocalDate dateOfBirth;
 11 |     private Boolean active;
 12 | 
 13 |     public String getEmail() { return email; }
 14 |     public void setEmail(String email) { this.email = email; }
 15 |     public String getPassword() { return password; }
 16 |     public void setPassword(String password) { this.password = password; }
 17 |     public String getPhoneNumber() { return phoneNumber; }
 18 |     public void setPhoneNumber(String phoneNumber) { this.phoneNumber = phoneNumber; }
 19 |     public String getName() { return name; }
 20 |     public void setName(String name) { this.name = name; }
 21 |     public LocalDate getDateOfBirth() { return dateOfBirth; }
 22 |     public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }
 23 |     public Boolean getActive() { return active; }
 24 |     public void setActive(Boolean active) { this.active = active; }
 25 | }
```


### dtos/request/EmployeeRequest.java

Nguồn: [EmployeeRequest.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/dtos/request/EmployeeRequest.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;
  2 | 
  3 | import vn.edu.iuh.tiemgiatsaykkkt.enums.WorkShift;
  4 | import vn.edu.iuh.tiemgiatsaykkkt.enums.WorkStatus;
  5 | import java.time.LocalDate;
  6 | 
  7 | public class EmployeeRequest {
  8 |     private String email;
  9 |     private String password;
 10 |     private String phoneNumber;
 11 |     private String name;
 12 |     private LocalDate dateOfBirth;
 13 |     private Boolean active;
 14 |     private LocalDate joinDate;
 15 |     private String address;
 16 |     private WorkStatus workStatus;
 17 |     private WorkShift shift;
 18 |     private Long roleId;
 19 | 
 20 |     public String getEmail() { return email; }
 21 |     public void setEmail(String email) { this.email = email; }
 22 |     public String getPassword() { return password; }
 23 |     public void setPassword(String password) { this.password = password; }
 24 |     public String getPhoneNumber() { return phoneNumber; }
 25 |     public void setPhoneNumber(String phoneNumber) { this.phoneNumber = phoneNumber; }
 26 |     public String getName() { return name; }
 27 |     public void setName(String name) { this.name = name; }
 28 |     public LocalDate getDateOfBirth() { return dateOfBirth; }
 29 |     public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }
 30 |     public Boolean getActive() { return active; }
 31 |     public void setActive(Boolean active) { this.active = active; }
 32 |     public LocalDate getJoinDate() { return joinDate; }
 33 |     public void setJoinDate(LocalDate joinDate) { this.joinDate = joinDate; }
 34 |     public String getAddress() { return address; }
 35 |     public void setAddress(String address) { this.address = address; }
 36 |     public WorkStatus getWorkStatus() { return workStatus; }
 37 |     public void setWorkStatus(WorkStatus workStatus) { this.workStatus = workStatus; }
 38 |     public WorkShift getShift() { return shift; }
 39 |     public void setShift(WorkShift shift) { this.shift = shift; }
 40 |     public Long getRoleId() { return roleId; }
 41 |     public void setRoleId(Long roleId) { this.roleId = roleId; }
 42 | }
```


### dtos/request/AddressRequest.java

Nguồn: [AddressRequest.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/dtos/request/AddressRequest.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;
  2 | 
  3 | public class AddressRequest {
  4 |     private String address;
  5 |     private Boolean isDefault;
  6 |     private Long deliveryAreaId;
  7 | 
  8 |     public String getAddress() { return address; }
  9 |     public void setAddress(String address) { this.address = address; }
 10 |     public Boolean getIsDefault() { return isDefault; }
 11 |     public void setIsDefault(Boolean isDefault) { this.isDefault = isDefault; }
 12 |     public Long getDeliveryAreaId() { return deliveryAreaId; }
 13 |     public void setDeliveryAreaId(Long deliveryAreaId) { this.deliveryAreaId = deliveryAreaId; }
 14 | }
```


### dtos/request/CartItemRequest.java

Nguồn: [CartItemRequest.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/dtos/request/CartItemRequest.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.dtos.request;
  2 | 
  3 | public class CartItemRequest {
  4 |     private Long serviceId;
  5 |     private double quantity;
  6 | 
  7 |     public Long getServiceId() { return serviceId; }
  8 |     public void setServiceId(Long serviceId) { this.serviceId = serviceId; }
  9 |     public double getQuantity() { return quantity; }
 10 |     public void setQuantity(double quantity) { this.quantity = quantity; }
 11 | }
```


### dtos/response/AccountResponse.java

Nguồn: [AccountResponse.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/dtos/response/AccountResponse.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;
  2 | 
  3 | import com.fasterxml.jackson.annotation.JsonInclude;
  4 | import vn.edu.iuh.tiemgiatsaykkkt.enums.WorkShift;
  5 | import vn.edu.iuh.tiemgiatsaykkkt.enums.WorkStatus;
  6 | import java.time.LocalDate;
  7 | 
  8 | @JsonInclude(JsonInclude.Include.NON_NULL)
  9 | public class AccountResponse {
 10 |     private Long id;
 11 |     private String email;
 12 |     private String phoneNumber;
 13 |     private String name;
 14 |     private LocalDate dateOfBirth;
 15 |     private Boolean active;
 16 |     private String accountType;
 17 |     private LocalDate joinDate;
 18 |     private String address;
 19 |     private WorkStatus workStatus;
 20 |     private WorkShift shift;
 21 |     private Long roleId;
 22 |     private String roleName;
 23 | 
 24 |     public Long getId() { return id; }
 25 |     public void setId(Long id) { this.id = id; }
 26 |     public String getEmail() { return email; }
 27 |     public void setEmail(String email) { this.email = email; }
 28 |     public String getPhoneNumber() { return phoneNumber; }
 29 |     public void setPhoneNumber(String phoneNumber) { this.phoneNumber = phoneNumber; }
 30 |     public String getName() { return name; }
 31 |     public void setName(String name) { this.name = name; }
 32 |     public LocalDate getDateOfBirth() { return dateOfBirth; }
 33 |     public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }
 34 |     public Boolean getActive() { return active; }
 35 |     public void setActive(Boolean active) { this.active = active; }
 36 |     public String getAccountType() { return accountType; }
 37 |     public void setAccountType(String accountType) { this.accountType = accountType; }
 38 |     public LocalDate getJoinDate() { return joinDate; }
 39 |     public void setJoinDate(LocalDate joinDate) { this.joinDate = joinDate; }
 40 |     public String getAddress() { return address; }
 41 |     public void setAddress(String address) { this.address = address; }
 42 |     public WorkStatus getWorkStatus() { return workStatus; }
 43 |     public void setWorkStatus(WorkStatus workStatus) { this.workStatus = workStatus; }
 44 |     public WorkShift getShift() { return shift; }
 45 |     public void setShift(WorkShift shift) { this.shift = shift; }
 46 |     public Long getRoleId() { return roleId; }
 47 |     public void setRoleId(Long roleId) { this.roleId = roleId; }
 48 |     public String getRoleName() { return roleName; }
 49 |     public void setRoleName(String roleName) { this.roleName = roleName; }
 50 | }
```


### dtos/response/AddressResponse.java

Nguồn: [AddressResponse.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/dtos/response/AddressResponse.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;
  2 | 
  3 | public class AddressResponse {
  4 |     private Long id;
  5 |     private String address;
  6 |     private Boolean isDefault;
  7 |     private Long deliveryAreaId;
  8 |     private String deliveryAreaName;
  9 | 
 10 |     public Long getId() { return id; }
 11 |     public void setId(Long id) { this.id = id; }
 12 |     public String getAddress() { return address; }
 13 |     public void setAddress(String address) { this.address = address; }
 14 |     public Boolean getIsDefault() { return isDefault; }
 15 |     public void setIsDefault(Boolean isDefault) { this.isDefault = isDefault; }
 16 |     public Long getDeliveryAreaId() { return deliveryAreaId; }
 17 |     public void setDeliveryAreaId(Long deliveryAreaId) { this.deliveryAreaId = deliveryAreaId; }
 18 |     public String getDeliveryAreaName() { return deliveryAreaName; }
 19 |     public void setDeliveryAreaName(String deliveryAreaName) { this.deliveryAreaName = deliveryAreaName; }
 20 | }
```


### dtos/response/CartResponse.java

Nguồn: [CartResponse.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/dtos/response/CartResponse.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;
  2 | 
  3 | import java.util.ArrayList;
  4 | import java.util.List;
  5 | 
  6 | public class CartResponse {
  7 |     private Long id;
  8 |     private Long customerId;
  9 |     private List<CartItemResponse> items = new ArrayList<>();
 10 |     private double total;
 11 | 
 12 |     public Long getId() { return id; }
 13 |     public void setId(Long id) { this.id = id; }
 14 |     public Long getCustomerId() { return customerId; }
 15 |     public void setCustomerId(Long customerId) { this.customerId = customerId; }
 16 |     public List<CartItemResponse> getItems() { return items; }
 17 |     public void setItems(List<CartItemResponse> items) { this.items = items; }
 18 |     public double getTotal() { return total; }
 19 |     public void setTotal(double total) { this.total = total; }
 20 | }
```


### dtos/response/CartItemResponse.java

Nguồn: [CartItemResponse.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/dtos/response/CartItemResponse.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;
  2 | 
  3 | public class CartItemResponse {
  4 |     private Long id;
  5 |     private Long serviceId;
  6 |     private String serviceName;
  7 |     private String unit;
  8 |     private double unitPrice;
  9 |     private double quantity;
 10 |     private double subtotal;
 11 | 
 12 |     public Long getId() { return id; }
 13 |     public void setId(Long id) { this.id = id; }
 14 |     public Long getServiceId() { return serviceId; }
 15 |     public void setServiceId(Long serviceId) { this.serviceId = serviceId; }
 16 |     public String getServiceName() { return serviceName; }
 17 |     public void setServiceName(String serviceName) { this.serviceName = serviceName; }
 18 |     public String getUnit() { return unit; }
 19 |     public void setUnit(String unit) { this.unit = unit; }
 20 |     public double getUnitPrice() { return unitPrice; }
 21 |     public void setUnitPrice(double unitPrice) { this.unitPrice = unitPrice; }
 22 |     public double getQuantity() { return quantity; }
 23 |     public void setQuantity(double quantity) { this.quantity = quantity; }
 24 |     public double getSubtotal() { return subtotal; }
 25 |     public void setSubtotal(double subtotal) { this.subtotal = subtotal; }
 26 | }
```


### dtos/response/ReportSummaryResponse.java

Nguồn: [ReportSummaryResponse.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/dtos/response/ReportSummaryResponse.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;
  2 | 
  3 | import java.time.LocalDate;
  4 | import java.util.LinkedHashMap;
  5 | import java.util.ArrayList;
  6 | import java.util.List;
  7 | import java.util.Map;
  8 | 
  9 | public class ReportSummaryResponse {
 10 |     private LocalDate from;
 11 |     private LocalDate to;
 12 |     private long totalOrders;
 13 |     private long completedOrders;
 14 |     private long totalCustomers;
 15 |     private long activeCustomers;
 16 |     private double revenue;
 17 |     private Map<String, Long> ordersByStatus = new LinkedHashMap<>();
 18 |     private Map<String, Double> serviceQuantities = new LinkedHashMap<>();
 19 |     private String mostUsedService;
 20 |     private double mostUsedServiceQuantity;
 21 |     private List<ShipperDeliverySummaryResponse> shipperDeliverySummaries = new ArrayList<>();
 22 | 
 23 |     public LocalDate getFrom() { return from; }
 24 |     public void setFrom(LocalDate from) { this.from = from; }
 25 |     public LocalDate getTo() { return to; }
 26 |     public void setTo(LocalDate to) { this.to = to; }
 27 |     public long getTotalOrders() { return totalOrders; }
 28 |     public void setTotalOrders(long totalOrders) { this.totalOrders = totalOrders; }
 29 |     public long getCompletedOrders() { return completedOrders; }
 30 |     public void setCompletedOrders(long completedOrders) { this.completedOrders = completedOrders; }
 31 |     public long getTotalCustomers() { return totalCustomers; }
 32 |     public void setTotalCustomers(long totalCustomers) { this.totalCustomers = totalCustomers; }
 33 |     public long getActiveCustomers() { return activeCustomers; }
 34 |     public void setActiveCustomers(long activeCustomers) { this.activeCustomers = activeCustomers; }
 35 |     public double getRevenue() { return revenue; }
 36 |     public void setRevenue(double revenue) { this.revenue = revenue; }
 37 |     public Map<String, Long> getOrdersByStatus() { return ordersByStatus; }
 38 |     public void setOrdersByStatus(Map<String, Long> ordersByStatus) { this.ordersByStatus = ordersByStatus; }
 39 |     public Map<String, Double> getServiceQuantities() { return serviceQuantities; }
 40 |     public void setServiceQuantities(Map<String, Double> serviceQuantities) { this.serviceQuantities = serviceQuantities; }
 41 |     public String getMostUsedService() { return mostUsedService; }
 42 |     public void setMostUsedService(String mostUsedService) { this.mostUsedService = mostUsedService; }
 43 |     public double getMostUsedServiceQuantity() { return mostUsedServiceQuantity; }
 44 |     public void setMostUsedServiceQuantity(double mostUsedServiceQuantity) { this.mostUsedServiceQuantity = mostUsedServiceQuantity; }
 45 |     public List<ShipperDeliverySummaryResponse> getShipperDeliverySummaries() { return shipperDeliverySummaries; }
 46 |     public void setShipperDeliverySummaries(List<ShipperDeliverySummaryResponse> shipperDeliverySummaries) { this.shipperDeliverySummaries = shipperDeliverySummaries; }
 47 | }
```


### dtos/response/ShipperDeliverySummaryResponse.java

Nguồn: [ShipperDeliverySummaryResponse.java](../Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt/dtos/response/ShipperDeliverySummaryResponse.java).

```text
  1 | package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;
  2 | 
  3 | public class ShipperDeliverySummaryResponse {
  4 |     private Long shipperId;
  5 |     private String shipperName;
  6 |     private long pickedUpOrders;
  7 |     private long deliveredOrders;
  8 | 
  9 |     public Long getShipperId() { return shipperId; }
 10 |     public void setShipperId(Long shipperId) { this.shipperId = shipperId; }
 11 |     public String getShipperName() { return shipperName; }
 12 |     public void setShipperName(String shipperName) { this.shipperName = shipperName; }
 13 |     public long getPickedUpOrders() { return pickedUpOrders; }
 14 |     public void setPickedUpOrders(long pickedUpOrders) { this.pickedUpOrders = pickedUpOrders; }
 15 |     public long getDeliveredOrders() { return deliveredOrders; }
 16 |     public void setDeliveredOrders(long deliveredOrders) { this.deliveredOrders = deliveredOrders; }
 17 | }
```
