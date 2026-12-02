-- Dữ liệu mẫu cho hệ thống Tiệm giặt sấy KKKT (MariaDB)
-- CẢNH BÁO: file này XÓA dữ liệu đang có trong các bảng nghiệp vụ rồi nạp lại.
-- Thứ tự chạy: schema.sql -> sample_data.sql -> mongo_seed.js (nhật ký đơn + hành vi khách bên MongoDB).
--
-- Mọi ngày giờ tính theo NGÀY CHẠY FILE (@d0 = CURDATE()), nên nạp lúc nào thì
-- shipper cũng có việc hôm nay, báo cáo có doanh thu gần đây. Hãy chạy mongo_seed.js CÙNG NGÀY
-- để nhật ký bên MongoDB khớp ngày giờ với MariaDB.
--
-- Mật khẩu mọi tài khoản mẫu: 123456 (lưu dạng BCrypt).
-- Quy tắc tiền khớp code: tổng = tiền dịch vụ - giảm giá + phí ship;
-- phí ship = phí phường x số chiều tận nhà (lấy, giao); giảm giá theo khuyến mãi đủ số kg.
-- Thanh toán 1 lần khi khách nhận lại đồ, nên chỉ đơn Hoàn tất mới có dòng payment.

CREATE DATABASE IF NOT EXISTS tiemgiatsaykkkt CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE tiemgiatsaykkkt;

SET NAMES utf8mb4;
SET @d0 = CURDATE();
SET FOREIGN_KEY_CHECKS = 0;

TRUNCATE TABLE delivery_image;
TRUNCATE TABLE delivery_assignment;
TRUNCATE TABLE support_request;
TRUNCATE TABLE review;
TRUNCATE TABLE order_image;
TRUNCATE TABLE payment;
TRUNCATE TABLE order_detail;
TRUNCATE TABLE cart_detail;
TRUNCATE TABLE cart;
TRUNCATE TABLE address;
TRUNCATE TABLE orders;
TRUNCATE TABLE service;
TRUNCATE TABLE service_category;
TRUNCATE TABLE promotion;
TRUNCATE TABLE payment_method;
TRUNCATE TABLE delivery_session;
TRUNCATE TABLE delivery_area;
TRUNCATE TABLE employee;
TRUNCATE TABLE customer;
TRUNCATE TABLE `user`;
TRUNCATE TABLE role;
SET FOREIGN_KEY_CHECKS = 1;

-- =========================================================
-- 1. VAI TRÒ VÀ NGƯỜI DÙNG
-- =========================================================

INSERT INTO role (id, name, description) VALUES
(1, 'ADMIN',   'Quản trị hệ thống'),
(2, 'STAFF',   'Nhân viên tiếp nhận tại quầy'),
(3, 'SHIPPER', 'Nhân viên lấy và giao đồ');

-- 7 nhân viên (1 quản lý, 2 quầy, 4 shipper: 1 đang thử việc, 1 đã nghỉ) và 18 khách (1 tài khoản bị khóa).
INSERT INTO `user` (id, email, password, phone_number, name, date_of_birth, active) VALUES
(1, 'an@gmail.com', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0901000001', 'Nguyễn Văn An', '2002-05-10', 1),
(2, 'binh@gmail.com', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0901000002', 'Trần Thị Bình', '2001-08-20', 1),
(3, 'quay@kkkt.vn', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0902000001', 'Lê Nhân Viên', '2000-01-15', 1),
(4, 'ship@kkkt.vn', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0902000002', 'Phạm Giao Hàng', '1999-11-30', 1),
(5, 'admin@kkkt.vn', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0902000003', 'Nguyễn Quản Trị', '1995-06-12', 1),
(6, 'chi@gmail.com', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0901000003', 'Lê Minh Chi', '2003-03-25', 1),
(7, 'quay2@kkkt.vn', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0902000004', 'Võ Thị Thu Hà', '2001-09-02', 1),
(8, 'ship2@kkkt.vn', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0902000005', 'Đặng Văn Tài', '1998-04-18', 1),
(9, 'ship3@kkkt.vn', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0902000006', 'Huỳnh Minh Khoa', '2003-12-07', 1),
(10, 'hung.shipper@kkkt.vn', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0902000007', 'Trương Văn Hùng', '1997-07-21', 0),
(11, 'dung.pham@gmail.com', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0901000004', 'Phạm Thu Dung', '1998-02-14', 1),
(12, 'huy.hoang@gmail.com', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0901000005', 'Hoàng Gia Huy', '2000-10-03', 1),
(13, 'lan.do@gmail.com', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0901000006', 'Đỗ Ngọc Lan', '1996-06-30', 1),
(14, 'minh.bui@gmail.com', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0901000007', 'Bùi Quốc Minh', '1994-01-22', 1),
(15, 'nhi.vu@gmail.com', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0901000008', 'Vũ Thảo Nhi', '2004-04-09', 1),
(16, 'phuc.ngo@gmail.com', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0901000009', 'Ngô Đức Phúc', '1999-12-12', 1),
(17, 'quyen.ly@gmail.com', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0901000010', 'Lý Mỹ Quyên', '2002-07-17', 1),
(18, 'son.trinh@gmail.com', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0901000011', 'Trịnh Hoài Sơn', '1993-03-05', 1),
(19, 'tram.phan@gmail.com', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0901000012', 'Phan Bảo Trâm', '2001-11-27', 1),
(20, 'tuan.mai@gmail.com', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0901000013', 'Mai Anh Tuấn', '1997-08-08', 1),
(21, 'vy.dinh@gmail.com', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0901000014', 'Đinh Khánh Vy', '2003-05-19', 1),
(22, 'xuan.cao@gmail.com', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0901000015', 'Cao Thanh Xuân', '1995-09-25', 1),
(23, 'yen.ta@gmail.com', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0901000016', 'Tạ Minh Yến', '2000-02-02', 1),
(24, 'dat.lam@gmail.com', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0901000017', 'Lâm Hữu Đạt', '1998-10-10', 1),
(25, 'han.chau@gmail.com', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0901000018', 'Châu Ngọc Hân', '2002-12-21', 0),
(26, 'quay3@kkkt.vn', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0902000008', 'Ngô Thị Hương', '2002-08-11', 1),
(27, 'ship4@kkkt.vn', '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0902000009', 'Lý Văn Phát', '1999-03-16', 1);

INSERT INTO customer (id) VALUES
(1), (2), (6), (11), (12), (13), (14), (15), (16), (17), (18), (19), (20), (21), (22), (23), (24), (25);

INSERT INTO employee (id, join_date, address, work_status, shift, role_id) VALUES
(3, '2026-01-01', 'Gò Vấp, TP.HCM', 'ACTIVE', 'MORNING', 2),
(4, '2026-02-01', 'Bình Thạnh, TP.HCM', 'ACTIVE', 'FULL_TIME', 3),
(5, '2025-01-01', 'Quận 1, TP.HCM', 'ACTIVE', 'FULL_TIME', 1),
(7, '2026-03-01', 'Gò Vấp, TP.HCM', 'ACTIVE', 'AFTERNOON', 2),
(8, '2026-05-10', 'Gò Vấp, TP.HCM', 'ACTIVE', 'MORNING', 3),
(9, DATE_ADD(@d0, INTERVAL -17 DAY), 'Phú Nhuận, TP.HCM', 'PROBATION', 'AFTERNOON', 3),
(10, '2026-01-15', 'Gò Vấp, TP.HCM', 'INACTIVE', 'FULL_TIME', 3),
(26, '2026-06-01', 'Tân Bình, TP.HCM', 'ACTIVE', 'EVENING', 2),
(27, '2026-06-15', 'Gò Vấp, TP.HCM', 'ACTIVE', 'EVENING', 3);

-- =========================================================
-- 2. DỊCH VỤ, GIAO NHẬN, THANH TOÁN, KHUYẾN MÃI
-- =========================================================

INSERT INTO service_category (id, name) VALUES
(1, 'Giặt sấy'),
(2, 'Giặt hấp'),
(3, 'Vệ sinh đồ dùng');

INSERT INTO service (id, name, description, price, unit, is_active, category_id) VALUES
(1, 'Giặt sấy thường',  'Giặt, sấy khô và gấp gọn',          15000, 'KG',   1, 1),
(2, 'Giặt chăn mền',    'Giặt chăn, mền và drap giường',     50000, 'ITEM', 1, 1),
(3, 'Giặt hấp áo vest', 'Giặt khô và ủi áo vest',            80000, 'ITEM', 1, 2),
(4, 'Giặt giày',        'Dịch vụ đang tạm ngưng',             40000, 'ITEM', 0, 3),
(5, 'Giặt rèm cửa',     'Giặt và sấy rèm cửa theo kilogram',  30000, 'KG',   1, 3),
(6, 'Ủi quần áo',       'Ủi quần áo theo từng món',           10000, 'ITEM', 1, 2);

-- Thêm 50 dịch vụ tham khảo từ DryDesk POS (giá VNĐ thật, lấy 26/10/2026).
-- id từ 101 để không đụng dịch vụ 1-6 ở trên. Đơn vị gốc + số ngày xử lý ghi trong description.
INSERT INTO service_category (id, name) VALUES
(101, 'Giặt sấy theo kg'),
(102, 'Balo, giày dép, đồ da'),
(103, 'Đồ gia dụng'),
(104, 'Mũ bảo hiểm'),
(105, 'Dịch vụ đi kèm'),
(106, 'Giặt ủi theo món'),
(107, 'Ủi đồ theo món');

INSERT INTO service (id, name, description, price, unit, is_active, category_id) VALUES
(101, 'Giặt sấy đồ màu', 'Tính theo kg, xử lý 1 ngày', 15000, 'KG', 1, 101),
(102, 'Giặt sấy đồ lót', 'Tính theo kg, xử lý 1 ngày', 20000, 'KG', 1, 101),
(103, 'Giặt sấy đồ trắng', 'Tính theo kg, xử lý 1 ngày', 15000, 'KG', 1, 101),
(104, 'Giặt giày thể thao', 'Tính theo đôi, xử lý 3 ngày', 50000, 'ITEM', 1, 102),
(105, 'Giặt balo', 'Tính theo cái, xử lý 3 ngày', 50000, 'ITEM', 1, 102),
(106, 'Giặt dép Crocs', 'Tính theo đôi, xử lý 3 ngày', 30000, 'ITEM', 1, 102),
(107, 'Làm mới giày da', 'Tính theo đôi, xử lý 3 ngày', 70000, 'ITEM', 1, 102),
(108, 'Làm mới áo da', 'Tính theo lần, xử lý 5 ngày', 120000, 'ITEM', 1, 102),
(109, 'Giặt chăn', 'Tính theo kg, xử lý 3 ngày', 20000, 'KG', 1, 103),
(110, 'Giặt gối', 'Tính theo chiếc, xử lý 3 ngày', 30000, 'ITEM', 1, 103),
(111, 'Giặt rèm', 'Tính theo kg, xử lý 3 ngày', 35000, 'KG', 1, 103),
(112, 'Giặt thảm', 'Tính theo kg, xử lý 3 ngày', 30000, 'KG', 1, 103),
(113, 'Giặt gấu bông', 'Tính theo con, xử lý 5 ngày', 30000, 'ITEM', 1, 103),
(114, 'Giặt mũ bảo hiểm 1/2', 'Tính theo cái, xử lý 3 ngày', 30000, 'ITEM', 1, 104),
(115, 'Giặt mũ bảo hiểm 3/4', 'Tính theo cái, xử lý 3 ngày', 40000, 'ITEM', 1, 104),
(116, 'Giặt mũ bảo hiểm full face', 'Tính theo cái, xử lý 3 ngày', 50000, 'ITEM', 1, 104),
(117, 'Tẩy đồ', 'Tính theo lần, dịch vụ đi kèm', 20000, 'ITEM', 1, 105),
(118, 'Lấy ngay trong ngày', 'Tính theo lần, dịch vụ đi kèm', 20000, 'ITEM', 1, 105),
(119, 'Giặt ủi áo polo', 'Tính theo cái, xử lý 3 ngày', 30000, 'ITEM', 1, 106),
(120, 'Giặt ủi mũ', 'Tính theo cái, xử lý 3 ngày', 25000, 'ITEM', 1, 106),
(121, 'Giặt ủi quần ngắn', 'Tính theo cái, xử lý 3 ngày', 25000, 'ITEM', 1, 106),
(122, 'Giặt ủi váy', 'Tính theo cái, xử lý 3 ngày', 60000, 'ITEM', 1, 106),
(123, 'Giặt ủi đồ bộ', 'Tính theo bộ, xử lý 3 ngày', 60000, 'ITEM', 1, 106),
(124, 'Giặt ủi khăn choàng', 'Tính theo cái, xử lý 3 ngày', 30000, 'ITEM', 1, 106),
(125, 'Giặt ủi quần/áo nỉ', 'Tính theo cái, xử lý 3 ngày', 45000, 'ITEM', 1, 106),
(126, 'Giặt ủi áo dài', 'Tính theo bộ, xử lý 3 ngày', 90000, 'ITEM', 1, 106),
(127, 'Giặt ủi quần âu', 'Tính theo cái, xử lý 3 ngày', 35000, 'ITEM', 1, 106),
(128, 'Giặt ủi vest', 'Tính theo bộ, xử lý 3 ngày', 120000, 'ITEM', 1, 106),
(129, 'Giặt ủi áo len', 'Tính theo cái, xử lý 3 ngày', 50000, 'ITEM', 1, 106),
(130, 'Giặt ủi quần dài', 'Tính theo cái, xử lý 3 ngày', 35000, 'ITEM', 1, 106),
(131, 'Giặt ủi váy cưới', 'Tính theo cái, xử lý 5 ngày', 150000, 'ITEM', 1, 106),
(132, 'Giặt ủi áo sơ mi', 'Tính theo cái, xử lý 3 ngày', 30000, 'ITEM', 1, 106),
(133, 'Giặt ủi chân váy', 'Tính theo cái, xử lý 3 ngày', 35000, 'ITEM', 1, 106),
(134, 'Giặt ủi áo khoác', 'Tính theo cái, xử lý 3 ngày', 60000, 'ITEM', 1, 106),
(135, 'Ủi đồ bộ', 'Tính theo bộ, xử lý 3 ngày', 45000, 'ITEM', 1, 107),
(136, 'Ủi áo sơ mi', 'Tính theo cái, xử lý 3 ngày', 20000, 'ITEM', 1, 107),
(137, 'Ủi quần âu', 'Tính theo cái, xử lý 3 ngày', 25000, 'ITEM', 1, 107),
(138, 'Ủi vest', 'Tính theo bộ, xử lý 3 ngày', 90000, 'ITEM', 1, 107),
(139, 'Ủi áo khoác', 'Tính theo cái, xử lý 3 ngày', 40000, 'ITEM', 1, 107),
(140, 'Ủi mũ', 'Tính theo cái, xử lý 3 ngày', 18000, 'ITEM', 1, 107),
(141, 'Ủi khăn choàng', 'Tính theo cái, xử lý 3 ngày', 20000, 'ITEM', 1, 107),
(142, 'Ủi váy', 'Tính theo cái, xử lý 3 ngày', 45000, 'ITEM', 1, 107),
(143, 'Ủi chân váy', 'Tính theo cái, xử lý 3 ngày', 25000, 'ITEM', 1, 107),
(144, 'Ủi áo dài', 'Tính theo bộ, xử lý 3 ngày', 70000, 'ITEM', 1, 107),
(145, 'Ủi quần/áo nỉ', 'Tính theo cái, xử lý 3 ngày', 30000, 'ITEM', 1, 107),
(146, 'Ủi quần ngắn', 'Tính theo cái, xử lý 3 ngày', 18000, 'ITEM', 1, 107),
(147, 'Ủi quần dài', 'Tính theo cái, xử lý 3 ngày', 25000, 'ITEM', 1, 107),
(148, 'Ủi áo polo', 'Tính theo cái, xử lý 3 ngày', 20000, 'ITEM', 1, 107),
(149, 'Ủi váy cưới', 'Tính theo cái, xử lý 5 ngày', 120000, 'ITEM', 1, 107),
(150, 'Ủi áo len', 'Tính theo cái, xử lý 3 ngày', 35000, 'ITEM', 1, 107);

INSERT INTO delivery_area (id, name, fee_per_turn, is_active) VALUES
(1, 'Phường 1, Gò Vấp', 15000, 1),
(2, 'Phường 3, Gò Vấp', 20000, 1),
(3, 'Quận 1', 50000, 0),
(4, 'Phường 5, Gò Vấp', 15000, 1),
(5, 'Phường 7, Gò Vấp', 20000, 1),
(6, 'Phường 10, Gò Vấp', 25000, 1);

INSERT INTO delivery_session (id, name, start_time, end_time, is_active) VALUES
(1, 'Sáng',  '08:00:00', '11:00:00', 1),
(2, 'Chiều', '14:00:00', '17:00:00', 1),
(3, 'Tối',   '18:00:00', '20:00:00', 1);

-- VNPay tắt (is_active = 0): tiệm chỉ nhận Tiền mặt và PayOS.
INSERT INTO payment_method (id, name, description, is_active) VALUES
(1, 'Tiền mặt', 'Trả tiền mặt tại quầy hoặc cho shipper', 1),
(2, 'PayOS',    'Quét mã VietQR qua cổng PayOS',         1),
(3, 'VNPay',    'Cổng thanh toán trực tuyến VNPay',      0);

-- 1, 4-7: đang chạy; 2: đã tắt; 3: đã hết hạn (đơn tháng đầu có dùng); 8-11: sắp chạy (khách xem trước ở trang Khuyến mãi).
INSERT INTO promotion (id, name, start_date, end_date, kg, discount, active) VALUES
(1, 'Giặt từ 10 kg giảm 10%', DATE_ADD(@d0, INTERVAL -62 DAY), DATE_ADD(@d0, INTERVAL 29 DAY), 10, 10, 1),
(2, 'Khuyến mãi đầu năm', '2026-01-01', '2026-02-28', 5, 5, 0),
(3, 'Khai trương giảm 15% đơn từ 8 kg', DATE_ADD(@d0, INTERVAL -92 DAY), DATE_ADD(@d0, INTERVAL -63 DAY), 8, 15, 1),
(4, 'Giặt từ 5 kg giảm 5%', DATE_ADD(@d0, INTERVAL -20 DAY), DATE_ADD(@d0, INTERVAL 40 DAY), 5, 5, 1),
(5, 'Tri ân khách quen giảm 8% đơn từ 7 kg', DATE_ADD(@d0, INTERVAL -10 DAY), DATE_ADD(@d0, INTERVAL 20 DAY), 7, 8, 1),
(6, 'Đơn lớn từ 20 kg giảm 15%', DATE_ADD(@d0, INTERVAL -5 DAY), DATE_ADD(@d0, INTERVAL 55 DAY), 20, 15, 1),
(7, 'Giặt chăn mền cuối mùa giảm 12% đơn từ 12 kg', DATE_ADD(@d0, INTERVAL -3 DAY), DATE_ADD(@d0, INTERVAL 5 DAY), 12, 12, 1),
(8, 'Mùa mưa giặt sấy giảm 10% đơn từ 6 kg', DATE_ADD(@d0, INTERVAL 7 DAY), DATE_ADD(@d0, INTERVAL 45 DAY), 6, 10, 1),
(9, 'Chào năm mới giảm 20% đơn từ 15 kg', DATE_ADD(@d0, INTERVAL 30 DAY), DATE_ADD(@d0, INTERVAL 60 DAY), 15, 20, 1),
(10, 'Tết sum vầy giảm 18% đơn từ 10 kg', DATE_ADD(@d0, INTERVAL 50 DAY), DATE_ADD(@d0, INTERVAL 80 DAY), 10, 18, 1),
(11, 'Sinh nhật tiệm giảm 25% đơn từ 25 kg', DATE_ADD(@d0, INTERVAL 90 DAY), DATE_ADD(@d0, INTERVAL 97 DAY), 25, 25, 1);

-- =========================================================
-- 3. ĐỊA CHỈ VÀ GIỎ DỊCH VỤ
-- =========================================================

INSERT INTO address (id, address, is_default, customer_id, delivery_area_id) VALUES
(1, '12 Nguyễn Văn Lượng', 1, 1, 1),
(2, '45 Phan Văn Trị', 1, 2, 2),
(3, '88 Lê Đức Thọ', 1, 6, 1),
(4, '120 Quang Trung', 0, 1, 2),
(5, '23 Nguyễn Oanh', 1, 11, 4),
(6, '210 Phạm Văn Đồng', 1, 12, 5),
(7, '7 Dương Quảng Hàm', 1, 13, 6),
(8, '56 Lê Văn Thọ', 1, 14, 2),
(9, '301 Nguyễn Kiệm', 1, 15, 4),
(10, '14 Thống Nhất', 1, 16, 6),
(11, '92 Nguyễn Thái Sơn', 1, 17, 1),
(12, '35 Phan Huy Ích', 1, 18, 5),
(13, '18 Lê Lợi', 1, 19, 1),
(14, '140 Nguyễn Văn Bảo', 1, 20, 2),
(15, '66 Huỳnh Khương An', 1, 21, 4),
(16, '9 Trần Bá Giao', 1, 22, 5),
(17, '250 Lê Quang Định', 1, 23, 6),
(18, '41 Cây Trâm', 1, 24, 6),
(19, '77 Nguyễn Du', 1, 25, 1),
(20, '5 Nguyễn Văn Công', 0, 13, 5);

-- Mỗi khách có 1 giỏ; vài khách đang để sẵn dịch vụ trong giỏ.
INSERT INTO cart (id, customer_id) VALUES
(1, 1),
(2, 2),
(3, 6),
(4, 11),
(5, 12),
(6, 13),
(7, 14),
(8, 15),
(9, 16),
(10, 17),
(11, 18),
(12, 19),
(13, 20),
(14, 21),
(15, 22),
(16, 23),
(17, 24),
(18, 25);

INSERT INTO cart_detail (id, quantity, cart_id, service_id) VALUES
(1, 4.5, 1, 101),
(2, 3, 1, 132),
(3, 6, 2, 109),
(4, 1, 3, 128),
(5, 2, 3, 136),
(6, 2, 5, 104),
(7, 7.5, 11, 1),
(8, 1, 11, 116);

-- =========================================================
-- 4. ĐƠN HÀNG VÀ CHI TIẾT ĐƠN
-- 94 đơn trong khoảng 78 ngày gần nhất. Đơn tại quầy của khách vãng lai không có customer_id.
-- Đơn quá hạn giữ đồ 30 ngày, đơn giao hụt, đơn lấy hụt 2 lần bị hủy... đều có sẵn để demo.
-- =========================================================

INSERT INTO orders (id, status, total_price, discount_amount, shipping_fee, note, is_pickup, is_delivery, created_at, received_date, ready_date, returned_date, customer_name, customer_phone, receiver_name, receiver_phone, receiver_street, delivery_area_id, customer_id, receiving_staff_id, promotion_id, pickup_date, pickup_session_id, return_date, return_session_id) VALUES
(1, 'COMPLETED', 238500, 0, 20000, 'Đồ trắng giặt riêng giúp mình', 1, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -78 DAY), '09:20:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -78 DAY), '14:43:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -76 DAY), '16:05:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -74 DAY), '17:40:00'), 'Trần Thị Bình', '0901000002', 'Trần Thị Bình', '0901000002', '45 Phan Văn Trị', 2, 2, NULL, NULL, DATE_ADD(@d0, INTERVAL -78 DAY), 2, NULL, NULL),
(2, 'COMPLETED', 110500, 0, 25000, 'Đồ trắng giặt riêng giúp mình', 1, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -78 DAY), '14:48:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -78 DAY), '18:46:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -77 DAY), '15:19:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -76 DAY), '10:40:00'), 'Đỗ Ngọc Lan', '0901000006', 'Đỗ Ngọc Lan', '0901000006', '7 Dương Quảng Hàm', 6, 13, NULL, NULL, DATE_ADD(@d0, INTERVAL -78 DAY), 3, NULL, NULL),
(3, 'COMPLETED', 253350, 37650, 40000, 'Áo sơ mi ủi kỹ phần cổ', 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -77 DAY), '21:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -76 DAY), '15:11:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -73 DAY), '16:44:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -72 DAY), '14:42:00'), 'Mai Anh Tuấn', '0901000013', 'Mai Anh Tuấn', '0901000013', '140 Nguyễn Văn Bảo', 2, 20, NULL, 3, DATE_ADD(@d0, INTERVAL -76 DAY), 2, DATE_ADD(@d0, INTERVAL -72 DAY), 2),
(4, 'COMPLETED', 100000, 0, 0, NULL, 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -76 DAY), '14:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -76 DAY), '14:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -73 DAY), '16:31:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -72 DAY), '08:40:00'), 'Bác Tư', '0903456789', 'Bác Tư', '0903456789', NULL, NULL, NULL, 7, NULL, NULL, NULL, NULL, NULL),
(5, 'COMPLETED', 379350, 61650, 30000, NULL, 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -75 DAY), '20:05:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -74 DAY), '08:50:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -71 DAY), '15:35:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -70 DAY), '15:15:00'), 'Vũ Thảo Nhi', '0901000008', 'Vũ Thảo Nhi', '0901000008', '301 Nguyễn Kiệm', 4, 15, NULL, 3, DATE_ADD(@d0, INTERVAL -74 DAY), 1, DATE_ADD(@d0, INTERVAL -70 DAY), 2),
(6, 'COMPLETED', 39000, 0, 0, 'Áo sơ mi ủi kỹ phần cổ', 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -74 DAY), '09:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -74 DAY), '18:23:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -73 DAY), '15:23:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -71 DAY), '11:45:00'), 'Phan Bảo Trâm', '0901000012', 'Phan Bảo Trâm', '0901000012', '18 Lê Lợi', 1, 19, NULL, NULL, NULL, NULL, NULL, NULL),
(7, 'COMPLETED', 722750, 122250, 30000, NULL, 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -72 DAY), '14:55:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -72 DAY), '18:55:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -69 DAY), '15:42:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -68 DAY), '14:47:00'), 'Phan Bảo Trâm', '0901000012', 'Phan Bảo Trâm', '0901000012', '18 Lê Lợi', 1, 19, NULL, 3, DATE_ADD(@d0, INTERVAL -72 DAY), 3, DATE_ADD(@d0, INTERVAL -68 DAY), 2),
(8, 'COMPLETED', 330000, 0, 30000, 'Gọi trước khi tới giúp em', 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -71 DAY), '18:48:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -70 DAY), '14:43:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -67 DAY), '15:39:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -67 DAY), '19:04:00'), 'Phạm Thu Dung', '0901000004', 'Phạm Thu Dung', '0901000004', '23 Nguyễn Oanh', 4, 11, NULL, NULL, DATE_ADD(@d0, INTERVAL -70 DAY), 2, DATE_ADD(@d0, INTERVAL -67 DAY), 3),
(9, 'COMPLETED', 356400, 57600, 30000, 'Gọi trước khi tới giúp em', 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -70 DAY), '07:41:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -70 DAY), '14:31:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -67 DAY), '16:22:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -67 DAY), '19:09:00'), 'Vũ Thảo Nhi', '0901000008', 'Vũ Thảo Nhi', '0901000008', '301 Nguyễn Kiệm', 4, 15, NULL, 3, DATE_ADD(@d0, INTERVAL -70 DAY), 2, DATE_ADD(@d0, INTERVAL -67 DAY), 3),
(10, 'COMPLETED', 167000, 0, 15000, 'Gọi trước khi tới giúp em', 1, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -70 DAY), '08:12:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -70 DAY), '15:20:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -68 DAY), '16:39:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -68 DAY), '18:52:00'), 'Đinh Khánh Vy', '0901000014', 'Đinh Khánh Vy', '0901000014', '66 Huỳnh Khương An', 4, 21, NULL, NULL, DATE_ADD(@d0, INTERVAL -70 DAY), 2, NULL, NULL),
(11, 'COMPLETED', 302500, 0, 20000, 'Không dùng nước xả quá thơm', 0, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -69 DAY), '09:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -69 DAY), '15:58:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -67 DAY), '16:48:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -66 DAY), '15:04:00'), 'Trịnh Hoài Sơn', '0901000011', 'Trịnh Hoài Sơn', '0901000011', '35 Phan Huy Ích', 5, 18, NULL, NULL, NULL, NULL, DATE_ADD(@d0, INTERVAL -66 DAY), 2),
(12, 'COMPLETED', 153500, 0, 0, NULL, 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -69 DAY), '18:05:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -69 DAY), '18:05:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -66 DAY), '15:08:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -63 DAY), '12:45:00'), 'Anh Nam', '0935246810', 'Anh Nam', '0935246810', NULL, NULL, NULL, 7, NULL, NULL, NULL, NULL, NULL),
(13, 'COMPLETED', 236150, 32850, 50000, 'Áo sơ mi ủi kỹ phần cổ', 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -68 DAY), '15:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -67 DAY), '18:46:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -66 DAY), '15:20:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -65 DAY), '18:56:00'), 'Đỗ Ngọc Lan', '0901000006', 'Đỗ Ngọc Lan', '0901000006', '7 Dương Quảng Hàm', 6, 13, NULL, 3, DATE_ADD(@d0, INTERVAL -67 DAY), 3, DATE_ADD(@d0, INTERVAL -65 DAY), 3),
(14, 'COMPLETED', 115000, 0, 15000, 'Đồ trắng giặt riêng giúp mình', 0, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -67 DAY), '18:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -66 DAY), '12:38:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -63 DAY), '15:50:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -63 DAY), '19:07:00'), 'Phan Bảo Trâm', '0901000012', 'Phan Bảo Trâm', '0901000012', '18 Lê Lợi', 1, 19, NULL, NULL, NULL, NULL, DATE_ADD(@d0, INTERVAL -63 DAY), 3),
(15, 'CANCELLED', 180125, 27375, 25000, 'Đồ trắng giặt riêng giúp mình', 1, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -66 DAY), '09:20:00'), NULL, NULL, NULL, 'Ngô Đức Phúc', '0901000009', 'Ngô Đức Phúc', '0901000009', '14 Thống Nhất', 6, 16, NULL, 3, DATE_ADD(@d0, INTERVAL -66 DAY), 2, NULL, NULL),
(16, 'COMPLETED', 130500, 0, 30000, 'Đồ trắng giặt riêng giúp mình', 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -66 DAY), '20:20:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -64 DAY), '14:46:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -59 DAY), '15:11:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -59 DAY), '19:07:00'), 'Vũ Thảo Nhi', '0901000008', 'Vũ Thảo Nhi', '0901000008', '301 Nguyễn Kiệm', 4, 15, NULL, NULL, DATE_ADD(@d0, INTERVAL -64 DAY), 2, DATE_ADD(@d0, INTERVAL -59 DAY), 3),
(17, 'COMPLETED', 192000, 0, 15000, 'Để ở bảo vệ chung cư nếu không có nhà', 0, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -65 DAY), '16:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -65 DAY), '19:18:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -62 DAY), '15:56:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -62 DAY), '18:55:00'), 'Đinh Khánh Vy', '0901000014', 'Đinh Khánh Vy', '0901000014', '66 Huỳnh Khương An', 4, 21, NULL, NULL, NULL, NULL, DATE_ADD(@d0, INTERVAL -62 DAY), 3),
(18, 'COMPLETED', 318500, 0, 20000, NULL, 0, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -64 DAY), '17:55:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -64 DAY), '17:55:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -62 DAY), '16:59:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -61 DAY), '14:45:00'), 'Cao Thanh Xuân', '0901000015', 'Cao Thanh Xuân', '0901000015', '9 Trần Bá Giao', 5, 22, 7, NULL, NULL, NULL, DATE_ADD(@d0, INTERVAL -61 DAY), 2),
(19, 'COMPLETED', 152000, 0, 50000, NULL, 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -63 DAY), '16:41:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -61 DAY), '14:59:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -60 DAY), '15:39:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -59 DAY), '18:42:00'), 'Đỗ Ngọc Lan', '0901000006', 'Đỗ Ngọc Lan', '0901000006', '7 Dương Quảng Hàm', 6, 13, NULL, NULL, DATE_ADD(@d0, INTERVAL -61 DAY), 2, DATE_ADD(@d0, INTERVAL -59 DAY), 3),
(20, 'COMPLETED', 212650, 20850, 25000, 'Áo sơ mi ủi kỹ phần cổ', 1, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -62 DAY), '17:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -61 DAY), '09:10:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -58 DAY), '15:04:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -58 DAY), '16:06:00'), 'Lâm Hữu Đạt', '0901000017', 'Lâm Hữu Đạt', '0901000017', '41 Cây Trâm', 6, 24, NULL, 1, DATE_ADD(@d0, INTERVAL -61 DAY), 1, NULL, NULL),
(21, 'COMPLETED', 231500, 23500, 20000, NULL, 0, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -61 DAY), '08:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -61 DAY), '08:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -58 DAY), '16:22:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -58 DAY), '19:11:00'), 'Chị Hoa', '0938111222', 'Chị Hoa', '0938111222', '97 Quang Trung', 5, NULL, 3, 1, NULL, NULL, DATE_ADD(@d0, INTERVAL -58 DAY), 3),
(22, 'COMPLETED', 127500, 0, 30000, 'Áo sơ mi ủi kỹ phần cổ', 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -59 DAY), '09:20:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -59 DAY), '15:05:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -54 DAY), '16:43:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -53 DAY), '19:02:00'), 'Vũ Thảo Nhi', '0901000008', 'Vũ Thảo Nhi', '0901000008', '301 Nguyễn Kiệm', 4, 15, NULL, NULL, DATE_ADD(@d0, INTERVAL -59 DAY), 2, DATE_ADD(@d0, INTERVAL -53 DAY), 3),
(23, 'COMPLETED', 270500, 0, 50000, 'Gọi trước khi tới giúp em', 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -58 DAY), '14:20:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -58 DAY), '18:25:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -55 DAY), '15:31:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -55 DAY), '19:15:00'), 'Đỗ Ngọc Lan', '0901000006', 'Đỗ Ngọc Lan', '0901000006', '7 Dương Quảng Hàm', 6, 13, NULL, NULL, DATE_ADD(@d0, INTERVAL -58 DAY), 3, DATE_ADD(@d0, INTERVAL -55 DAY), 3),
(24, 'COMPLETED', 305500, 0, 40000, NULL, 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -57 DAY), '16:55:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -56 DAY), '15:15:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -53 DAY), '15:31:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -53 DAY), '18:59:00'), 'Bùi Quốc Minh', '0901000007', 'Bùi Quốc Minh', '0901000007', '56 Lê Văn Thọ', 2, 14, NULL, NULL, DATE_ADD(@d0, INTERVAL -56 DAY), 2, DATE_ADD(@d0, INTERVAL -53 DAY), 3),
(25, 'COMPLETED', 100000, 0, 0, NULL, 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -55 DAY), '18:48:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -55 DAY), '18:48:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -53 DAY), '15:50:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -51 DAY), '12:00:00'), 'Anh Khải', '0912777888', 'Anh Khải', '0912777888', NULL, NULL, NULL, 7, NULL, NULL, NULL, NULL, NULL),
(26, 'COMPLETED', 70000, 0, 0, NULL, 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -54 DAY), '13:05:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -54 DAY), '13:05:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -53 DAY), '16:44:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -53 DAY), '19:07:00'), 'Bùi Quốc Minh', '0901000007', 'Bùi Quốc Minh', '0901000007', NULL, NULL, 14, 7, NULL, NULL, NULL, NULL, NULL),
(27, 'COMPLETED', 181500, 0, 0, NULL, 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -54 DAY), '15:12:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -54 DAY), '15:12:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -51 DAY), '16:12:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -51 DAY), '17:22:00'), 'Vũ Thảo Nhi', '0901000008', 'Vũ Thảo Nhi', '0901000008', NULL, NULL, 15, 7, NULL, NULL, NULL, NULL, NULL),
(28, 'COMPLETED', 341850, 34650, 30000, 'Không dùng nước xả quá thơm', 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -52 DAY), '21:41:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -51 DAY), '09:21:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -48 DAY), '16:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -48 DAY), '18:59:00'), 'Đinh Khánh Vy', '0901000014', 'Đinh Khánh Vy', '0901000014', '66 Huỳnh Khương An', 4, 21, NULL, 1, DATE_ADD(@d0, INTERVAL -51 DAY), 1, DATE_ADD(@d0, INTERVAL -48 DAY), 3),
(29, 'COMPLETED', 125500, 0, 0, 'Gọi trước khi tới giúp em', 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -50 DAY), '18:05:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -49 DAY), '10:28:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -47 DAY), '16:09:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -47 DAY), '18:02:00'), 'Lý Mỹ Quyên', '0901000010', 'Lý Mỹ Quyên', '0901000010', '92 Nguyễn Thái Sơn', 1, 17, NULL, NULL, NULL, NULL, NULL, NULL),
(30, 'COMPLETED', 205000, 0, 15000, NULL, 1, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -49 DAY), '10:41:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -49 DAY), '15:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -46 DAY), '15:16:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -45 DAY), '16:10:00'), 'Phan Bảo Trâm', '0901000012', 'Phan Bảo Trâm', '0901000012', '18 Lê Lợi', 1, 19, NULL, NULL, DATE_ADD(@d0, INTERVAL -49 DAY), 2, NULL, NULL),
(31, 'COMPLETED', 470000, 0, 0, NULL, 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -48 DAY), '17:20:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -48 DAY), '17:20:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -45 DAY), '15:29:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -44 DAY), '08:20:00'), 'Mai Anh Tuấn', '0901000013', 'Mai Anh Tuấn', '0901000013', NULL, NULL, 20, 7, NULL, NULL, NULL, NULL, NULL),
(32, 'COMPLETED', 308000, 0, 20000, 'Áo sơ mi ủi kỹ phần cổ', 0, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -48 DAY), '18:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -47 DAY), '17:58:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -44 DAY), '15:58:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -43 DAY), '18:57:00'), 'Trần Thị Bình', '0901000002', 'Trần Thị Bình', '0901000002', '45 Phan Văn Trị', 2, 2, NULL, NULL, NULL, NULL, DATE_ADD(@d0, INTERVAL -43 DAY), 3),
(33, 'COMPLETED', 127500, 0, 15000, 'Để ở bảo vệ chung cư nếu không có nhà', 1, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -47 DAY), '11:05:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -47 DAY), '15:05:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -42 DAY), '16:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -40 DAY), '17:20:00'), 'Lý Mỹ Quyên', '0901000010', 'Lý Mỹ Quyên', '0901000010', '92 Nguyễn Thái Sơn', 1, 17, NULL, NULL, DATE_ADD(@d0, INTERVAL -47 DAY), 2, NULL, NULL),
(34, 'COMPLETED', 165500, 0, 50000, NULL, 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -46 DAY), '17:05:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -45 DAY), '14:55:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -44 DAY), '15:15:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -44 DAY), '18:52:00'), 'Đỗ Ngọc Lan', '0901000006', 'Đỗ Ngọc Lan', '0901000006', '7 Dương Quảng Hàm', 6, 13, NULL, NULL, DATE_ADD(@d0, INTERVAL -45 DAY), 2, DATE_ADD(@d0, INTERVAL -44 DAY), 3),
(35, 'COMPLETED', 330900, 35100, 15000, NULL, 0, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -45 DAY), '15:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -45 DAY), '15:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -42 DAY), '16:14:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -41 DAY), '14:41:00'), 'Bác Tư', '0903456789', 'Bác Tư', '0903456789', '182 Lê Đức Thọ', 1, NULL, 7, 1, NULL, NULL, DATE_ADD(@d0, INTERVAL -41 DAY), 2),
(36, 'COMPLETED', 166000, 0, 0, 'Không dùng nước xả quá thơm', 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -44 DAY), '20:12:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -43 DAY), '12:38:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -42 DAY), '15:05:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -40 DAY), '10:45:00'), 'Trịnh Hoài Sơn', '0901000011', 'Trịnh Hoài Sơn', '0901000011', '35 Phan Huy Ích', 5, 18, NULL, NULL, NULL, NULL, NULL, NULL),
(37, 'COMPLETED', 260000, 0, 50000, 'Không dùng nước xả quá thơm', 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -43 DAY), '07:12:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -43 DAY), '14:34:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -40 DAY), '16:53:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -39 DAY), '19:12:00'), 'Lâm Hữu Đạt', '0901000017', 'Lâm Hữu Đạt', '0901000017', '41 Cây Trâm', 6, 24, NULL, NULL, DATE_ADD(@d0, INTERVAL -43 DAY), 2, DATE_ADD(@d0, INTERVAL -39 DAY), 3),
(38, 'COMPLETED', 121500, 0, 15000, 'Không dùng nước xả quá thơm', 0, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -42 DAY), '12:12:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -42 DAY), '19:23:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -41 DAY), '16:57:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -41 DAY), '19:03:00'), 'Nguyễn Văn An', '0901000001', 'Nguyễn Văn An', '0901000001', '12 Nguyễn Văn Lượng', 1, 1, NULL, NULL, NULL, NULL, DATE_ADD(@d0, INTERVAL -41 DAY), 3),
(39, 'COMPLETED', 476500, 0, 30000, 'Áo sơ mi ủi kỹ phần cổ', 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -41 DAY), '08:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -41 DAY), '15:02:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -38 DAY), '16:57:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -38 DAY), '18:38:00'), 'Lê Minh Chi', '0901000003', 'Lê Minh Chi', '0901000003', '88 Lê Đức Thọ', 1, 6, NULL, NULL, DATE_ADD(@d0, INTERVAL -41 DAY), 2, DATE_ADD(@d0, INTERVAL -38 DAY), 3),
(40, 'COMPLETED', 282550, 26950, 40000, 'Áo sơ mi ủi kỹ phần cổ', 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -40 DAY), '10:41:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -40 DAY), '14:52:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -38 DAY), '15:18:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -38 DAY), '18:33:00'), 'Trịnh Hoài Sơn', '0901000011', 'Trịnh Hoài Sơn', '0901000011', '35 Phan Huy Ích', 5, 18, NULL, 1, DATE_ADD(@d0, INTERVAL -40 DAY), 2, DATE_ADD(@d0, INTERVAL -38 DAY), 3),
(41, 'COMPLETED', 115000, 0, 20000, 'Để ở bảo vệ chung cư nếu không có nhà', 0, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -40 DAY), '21:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -39 DAY), '16:28:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -36 DAY), '15:27:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -35 DAY), '19:21:00'), 'Trần Thị Bình', '0901000002', 'Trần Thị Bình', '0901000002', '45 Phan Văn Trị', 2, 2, NULL, NULL, NULL, NULL, DATE_ADD(@d0, INTERVAL -35 DAY), 3),
(42, 'COMPLETED', 225750, 21750, 30000, NULL, 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -39 DAY), '13:48:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -39 DAY), '19:25:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -38 DAY), '16:44:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -37 DAY), '14:51:00'), 'Nguyễn Văn An', '0901000001', 'Nguyễn Văn An', '0901000001', '12 Nguyễn Văn Lượng', 1, 1, NULL, 1, DATE_ADD(@d0, INTERVAL -39 DAY), 3, DATE_ADD(@d0, INTERVAL -37 DAY), 2),
(43, 'COMPLETED', 115500, 0, 0, NULL, 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -39 DAY), '15:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -39 DAY), '15:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -38 DAY), '16:35:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -35 DAY), '13:10:00'), 'Anh Nam', '0935246810', 'Anh Nam', '0935246810', NULL, NULL, NULL, 7, NULL, NULL, NULL, NULL, NULL),
(44, 'COMPLETED', 242000, 0, 20000, NULL, 1, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -38 DAY), '11:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -38 DAY), '14:34:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -35 DAY), '15:50:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -34 DAY), '13:10:00'), 'Bùi Quốc Minh', '0901000007', 'Bùi Quốc Minh', '0901000007', '56 Lê Văn Thọ', 2, 14, NULL, NULL, DATE_ADD(@d0, INTERVAL -38 DAY), 2, NULL, NULL),
(45, 'COMPLETED', 140000, 0, 20000, NULL, 0, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -38 DAY), '12:55:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -38 DAY), '12:55:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -35 DAY), '16:26:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -34 DAY), '19:31:00'), 'Chị Mai', '0868135790', 'Chị Mai', '0868135790', '295 Quang Trung', 5, NULL, 3, NULL, NULL, NULL, DATE_ADD(@d0, INTERVAL -34 DAY), 3),
(46, 'CANCELLED', 249500, 0, 20000, 'Đồ trắng giặt riêng giúp mình', 1, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -37 DAY), '09:20:00'), NULL, NULL, NULL, 'Cao Thanh Xuân', '0901000015', 'Cao Thanh Xuân', '0901000015', '9 Trần Bá Giao', 5, 22, NULL, NULL, DATE_ADD(@d0, INTERVAL -37 DAY), 2, NULL, NULL),
(47, 'READY_FOR_PICKUP', 160000, 0, 0, NULL, 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -37 DAY), '15:20:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -37 DAY), '15:20:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -35 DAY), '16:30:00'), NULL, 'Anh Bảo', '0981357924', 'Anh Bảo', '0981357924', NULL, NULL, NULL, 7, NULL, NULL, NULL, NULL, NULL),
(48, 'COMPLETED', 145000, 0, 15000, NULL, 1, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -34 DAY), '09:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -34 DAY), '14:46:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -33 DAY), '16:31:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -32 DAY), '11:15:00'), 'Đinh Khánh Vy', '0901000014', 'Đinh Khánh Vy', '0901000014', '66 Huỳnh Khương An', 4, 21, NULL, NULL, DATE_ADD(@d0, INTERVAL -34 DAY), 2, NULL, NULL),
(49, 'COMPLETED', 336500, 0, 50000, 'Để ở bảo vệ chung cư nếu không có nhà', 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -32 DAY), '09:20:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -32 DAY), '14:33:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -29 DAY), '15:56:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -29 DAY), '19:05:00'), 'Đỗ Ngọc Lan', '0901000006', 'Đỗ Ngọc Lan', '0901000006', '7 Dương Quảng Hàm', 6, 13, NULL, NULL, DATE_ADD(@d0, INTERVAL -32 DAY), 2, DATE_ADD(@d0, INTERVAL -29 DAY), 3),
(50, 'COMPLETED', 168500, 0, 0, NULL, 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -30 DAY), '15:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -30 DAY), '18:23:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -27 DAY), '15:59:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -26 DAY), '12:00:00'), 'Đỗ Ngọc Lan', '0901000006', 'Đỗ Ngọc Lan', '0901000006', '7 Dương Quảng Hàm', 6, 13, NULL, NULL, NULL, NULL, NULL, NULL),
(51, 'COMPLETED', 80500, 0, 25000, NULL, 1, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -29 DAY), '15:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -29 DAY), '18:52:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -28 DAY), '16:31:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -27 DAY), '08:00:00'), 'Lâm Hữu Đạt', '0901000017', 'Lâm Hữu Đạt', '0901000017', '41 Cây Trâm', 6, 24, NULL, NULL, DATE_ADD(@d0, INTERVAL -29 DAY), 3, NULL, NULL),
(52, 'COMPLETED', 201000, 0, 0, NULL, 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -28 DAY), '19:48:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -28 DAY), '19:48:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -25 DAY), '16:35:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -22 DAY), '12:45:00'), 'Chị Hoa', '0938111222', 'Chị Hoa', '0938111222', NULL, NULL, NULL, 7, NULL, NULL, NULL, NULL, NULL),
(53, 'COMPLETED', 137500, 0, 40000, NULL, 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -27 DAY), '10:12:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -27 DAY), '15:08:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -26 DAY), '16:55:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -25 DAY), '19:05:00'), 'Mai Anh Tuấn', '0901000013', 'Mai Anh Tuấn', '0901000013', '140 Nguyễn Văn Bảo', 2, 20, NULL, NULL, DATE_ADD(@d0, INTERVAL -27 DAY), 2, DATE_ADD(@d0, INTERVAL -25 DAY), 3),
(54, 'COMPLETED', 139500, 0, 15000, 'Áo sơ mi ủi kỹ phần cổ', 0, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -26 DAY), '18:41:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -25 DAY), '16:58:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -24 DAY), '15:44:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -23 DAY), '18:27:00'), 'Phan Bảo Trâm', '0901000012', 'Phan Bảo Trâm', '0901000012', '18 Lê Lợi', 1, 19, NULL, NULL, NULL, NULL, DATE_ADD(@d0, INTERVAL -23 DAY), 3),
(55, 'COMPLETED', 170500, 0, 20000, NULL, 0, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -25 DAY), '19:05:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -25 DAY), '19:05:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -22 DAY), '15:15:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -22 DAY), '19:10:00'), 'Mai Anh Tuấn', '0901000013', 'Mai Anh Tuấn', '0901000013', '140 Nguyễn Văn Bảo', 2, 20, 7, NULL, NULL, NULL, DATE_ADD(@d0, INTERVAL -22 DAY), 3),
(56, 'COMPLETED', 531000, 0, 0, NULL, 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -24 DAY), '08:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -24 DAY), '08:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -21 DAY), '15:13:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -18 DAY), '08:20:00'), 'Lý Mỹ Quyên', '0901000010', 'Lý Mỹ Quyên', '0901000010', NULL, NULL, 17, 3, NULL, NULL, NULL, NULL, NULL),
(57, 'CANCELLED', 138500, 0, 20000, 'Không dùng nước xả quá thơm', 1, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -24 DAY), '19:10:00'), NULL, NULL, NULL, 'Trịnh Hoài Sơn', '0901000011', 'Trịnh Hoài Sơn', '0901000011', '35 Phan Huy Ích', 5, 18, NULL, NULL, DATE_ADD(@d0, INTERVAL -22 DAY), 1, NULL, NULL),
(58, 'COMPLETED', 281500, 0, 0, NULL, 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -23 DAY), '18:20:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -23 DAY), '18:20:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -20 DAY), '15:11:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -19 DAY), '18:00:00'), 'Chị Thảo', '0987123123', 'Chị Thảo', '0987123123', NULL, NULL, NULL, 7, NULL, NULL, NULL, NULL, NULL),
(59, 'COMPLETED', 173000, 0, 15000, 'Không dùng nước xả quá thơm', 1, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -20 DAY), '18:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -19 DAY), '15:11:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -18 DAY), '16:20:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -17 DAY), '10:45:00'), 'Phạm Thu Dung', '0901000004', 'Phạm Thu Dung', '0901000004', '23 Nguyễn Oanh', 4, 11, NULL, NULL, DATE_ADD(@d0, INTERVAL -19 DAY), 2, NULL, NULL),
(60, 'COMPLETED', 331500, 0, 40000, 'Đồ trắng giặt riêng giúp mình', 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -19 DAY), '14:41:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -19 DAY), '19:15:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -16 DAY), '16:22:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -15 DAY), '14:36:00'), 'Mai Anh Tuấn', '0901000013', 'Mai Anh Tuấn', '0901000013', '140 Nguyễn Văn Bảo', 2, 20, NULL, NULL, DATE_ADD(@d0, INTERVAL -19 DAY), 3, DATE_ADD(@d0, INTERVAL -15 DAY), 2),
(61, 'COMPLETED', 270000, 0, 20000, NULL, 0, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -18 DAY), '09:20:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -18 DAY), '09:20:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -15 DAY), '15:12:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -15 DAY), '19:01:00'), 'Chị Thảo', '0987123123', 'Chị Thảo', '0987123123', '69 Lê Đức Thọ', 2, NULL, 3, NULL, NULL, NULL, DATE_ADD(@d0, INTERVAL -15 DAY), 3),
(62, 'COMPLETED', 135000, 0, 25000, NULL, 0, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -16 DAY), '17:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -16 DAY), '17:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -13 DAY), '15:41:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -12 DAY), '19:00:00'), 'Lâm Hữu Đạt', '0901000017', 'Lâm Hữu Đạt', '0901000017', '41 Cây Trâm', 6, 24, 7, NULL, NULL, NULL, DATE_ADD(@d0, INTERVAL -12 DAY), 3),
(63, 'CANCELLED', 83000, 0, 20000, 'Gọi trước khi tới giúp em', 1, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -15 DAY), '09:20:00'), NULL, NULL, NULL, 'Hoàng Gia Huy', '0901000005', 'Hoàng Gia Huy', '0901000005', '210 Phạm Văn Đồng', 5, 12, NULL, NULL, DATE_ADD(@d0, INTERVAL -15 DAY), 2, NULL, NULL),
(64, 'COMPLETED', 230000, 0, 20000, 'Áo sơ mi ủi kỹ phần cổ', 0, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -15 DAY), '20:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -14 DAY), '10:28:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -11 DAY), '15:05:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -10 DAY), '14:38:00'), 'Bùi Quốc Minh', '0901000007', 'Bùi Quốc Minh', '0901000007', '56 Lê Văn Thọ', 2, 14, NULL, NULL, NULL, NULL, DATE_ADD(@d0, INTERVAL -10 DAY), 2),
(65, 'COMPLETED', 292500, 0, 0, NULL, 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -14 DAY), '12:48:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -14 DAY), '12:48:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -11 DAY), '16:11:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -11 DAY), '17:05:00'), 'Anh Nam', '0935246810', 'Anh Nam', '0935246810', NULL, NULL, NULL, 3, NULL, NULL, NULL, NULL, NULL),
(66, 'COMPLETED', 138000, 0, 30000, 'Gọi trước khi tới giúp em', 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -11 DAY), '17:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -10 DAY), '15:17:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -9 DAY), '15:59:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -9 DAY), '18:53:00'), 'Vũ Thảo Nhi', '0901000008', 'Vũ Thảo Nhi', '0901000008', '301 Nguyễn Kiệm', 4, 15, NULL, NULL, DATE_ADD(@d0, INTERVAL -10 DAY), 2, DATE_ADD(@d0, INTERVAL -9 DAY), 3),
(67, 'COMPLETED', 240600, 23400, 30000, NULL, 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -11 DAY), '17:48:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -10 DAY), '08:28:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -9 DAY), '16:54:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -8 DAY), '15:00:00'), 'Vũ Thảo Nhi', '0901000008', 'Vũ Thảo Nhi', '0901000008', '301 Nguyễn Kiệm', 4, 15, NULL, 1, DATE_ADD(@d0, INTERVAL -10 DAY), 1, DATE_ADD(@d0, INTERVAL -8 DAY), 2),
(68, 'COMPLETED', 343350, 38150, 0, NULL, 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -9 DAY), '17:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -9 DAY), '17:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -4 DAY), '16:07:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -4 DAY), '17:42:00'), 'Ngô Đức Phúc', '0901000009', 'Ngô Đức Phúc', '0901000009', NULL, NULL, 16, 7, 1, NULL, NULL, NULL, NULL),
(69, 'COMPLETED', 160500, 0, 0, NULL, 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -8 DAY), '08:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -8 DAY), '08:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -5 DAY), '15:18:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -4 DAY), '17:10:00'), 'Anh Nam', '0935246810', 'Anh Nam', '0935246810', NULL, NULL, NULL, 3, NULL, NULL, NULL, NULL, NULL),
(70, 'COMPLETED', 236000, 24000, 20000, NULL, 0, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -7 DAY), '09:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -7 DAY), '09:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -4 DAY), '15:59:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -3 DAY), '19:13:00'), 'Bùi Quốc Minh', '0901000007', 'Bùi Quốc Minh', '0901000007', '56 Lê Văn Thọ', 2, 14, 3, 1, NULL, NULL, DATE_ADD(@d0, INTERVAL -3 DAY), 3),
(71, 'READY_FOR_PICKUP', 279500, 0, 15000, 'Đồ trắng giặt riêng giúp mình', 1, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -6 DAY), '18:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -5 DAY), '09:01:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -4 DAY), '16:00:00'), NULL, 'Phan Bảo Trâm', '0901000012', 'Phan Bảo Trâm', '0901000012', NULL, 1, 19, NULL, NULL, DATE_ADD(@d0, INTERVAL -5 DAY), 1, NULL, NULL),
(72, 'COMPLETED', 152500, 0, 30000, 'Gọi trước khi tới giúp em', 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -6 DAY), '18:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -5 DAY), '08:48:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -3 DAY), '16:37:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -2 DAY), '18:24:00'), 'Lý Mỹ Quyên', '0901000010', 'Lý Mỹ Quyên', '0901000010', '92 Nguyễn Thái Sơn', 1, 17, NULL, NULL, DATE_ADD(@d0, INTERVAL -5 DAY), 1, DATE_ADD(@d0, INTERVAL -2 DAY), 3),
(73, 'COMPLETED', 58500, 0, 0, NULL, 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -5 DAY), '18:55:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -5 DAY), '18:55:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -4 DAY), '16:56:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '14:20:00'), 'Anh Nam', '0935246810', 'Anh Nam', '0935246810', NULL, NULL, NULL, 7, NULL, NULL, NULL, NULL, NULL),
(74, 'COMPLETED', 49500, 0, 0, NULL, 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -4 DAY), '09:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -4 DAY), '09:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -3 DAY), '16:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -2 DAY), '15:30:00'), 'Nguyễn Văn An', '0901000001', 'Nguyễn Văn An', '0901000001', NULL, NULL, 1, 3, NULL, NULL, NULL, NULL, NULL),
(75, 'COMPLETED', 141000, 0, 15000, 'Đồ trắng giặt riêng giúp mình', 1, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -4 DAY), '15:41:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -4 DAY), '19:11:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '15:46:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '16:29:00'), 'Lê Minh Chi', '0901000003', 'Lê Minh Chi', '0901000003', '88 Lê Đức Thọ', 1, 6, NULL, NULL, DATE_ADD(@d0, INTERVAL -4 DAY), 3, NULL, NULL),
(76, 'FAILED', 80000, 0, 50000, NULL, 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -4 DAY), '19:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -3 DAY), '08:59:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -2 DAY), '16:20:00'), NULL, 'Lâm Hữu Đạt', '0901000017', 'Lâm Hữu Đạt', '0901000017', '41 Cây Trâm', 6, 24, NULL, NULL, DATE_ADD(@d0, INTERVAL -3 DAY), 1, DATE_ADD(@d0, INTERVAL -1 DAY), 2),
(77, 'READY_FOR_PICKUP', 245000, 0, 30000, 'Để ở bảo vệ chung cư nếu không có nhà', 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -3 DAY), '08:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -3 DAY), '14:55:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '17:00:00'), NULL, 'Phạm Thu Dung', '0901000004', 'Phạm Thu Dung', '0901000004', '23 Nguyễn Oanh', 4, 11, NULL, NULL, DATE_ADD(@d0, INTERVAL -3 DAY), 2, DATE_ADD(@d0, INTERVAL 0 DAY), 3),
(78, 'DELIVERING', 370500, 0, 40000, 'Áo sơ mi ủi kỹ phần cổ', 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -3 DAY), '09:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -3 DAY), '14:55:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '15:40:00'), NULL, 'Hoàng Gia Huy', '0901000005', 'Hoàng Gia Huy', '0901000005', '210 Phạm Văn Đồng', 5, 12, NULL, NULL, DATE_ADD(@d0, INTERVAL -3 DAY), 2, DATE_ADD(@d0, INTERVAL 0 DAY), 1),
(79, 'COMPLETED', 360000, 0, 0, NULL, 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -3 DAY), '09:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -3 DAY), '09:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -2 DAY), '16:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '15:30:00'), 'Đỗ Ngọc Lan', '0901000006', 'Đỗ Ngọc Lan', '0901000006', NULL, NULL, 13, 3, NULL, NULL, NULL, NULL, NULL),
(80, 'READY_FOR_PICKUP', 128000, 0, 0, NULL, 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -3 DAY), '10:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -3 DAY), '10:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '16:10:00'), NULL, 'Chị Ngân', '0919246135', 'Chị Ngân', '0919246135', NULL, NULL, NULL, 3, NULL, NULL, NULL, NULL, NULL),
(81, 'COMPLETED', 60000, 0, 0, NULL, 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -2 DAY), '09:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -2 DAY), '09:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '16:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL 0 DAY), '08:30:00'), 'Chị Diễm', '0907112233', 'Chị Diễm', '0907112233', NULL, NULL, NULL, 3, NULL, NULL, NULL, NULL, NULL),
(82, 'COMPLETED', 58500, 0, 0, NULL, 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -2 DAY), '09:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -2 DAY), '09:30:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '16:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL 0 DAY), '08:30:00'), 'Cao Thanh Xuân', '0901000015', 'Cao Thanh Xuân', '0901000015', NULL, NULL, 22, 3, NULL, NULL, NULL, NULL, NULL),
(83, 'PROCESSING', 100000, 0, 40000, 'Đồ trắng giặt riêng giúp mình', 1, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -2 DAY), '10:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -2 DAY), '14:44:00'), NULL, NULL, 'Trần Thị Bình', '0901000002', 'Trần Thị Bình', '0901000002', '45 Phan Văn Trị', 2, 2, NULL, NULL, DATE_ADD(@d0, INTERVAL -2 DAY), 2, DATE_ADD(@d0, INTERVAL 1 DAY), 3),
(84, 'PROCESSING', 100000, 0, 0, NULL, 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '07:50:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '17:28:00'), NULL, NULL, 'Ngô Đức Phúc', '0901000009', 'Ngô Đức Phúc', '0901000009', '14 Thống Nhất', 6, 16, NULL, NULL, NULL, NULL, NULL, NULL),
(85, 'PROCESSING', 114000, 0, 15000, NULL, 0, 1, TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '09:15:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '09:15:00'), NULL, NULL, 'Đinh Khánh Vy', '0901000014', 'Đinh Khánh Vy', '0901000014', '66 Huỳnh Khương An', 4, 21, 3, NULL, NULL, NULL, DATE_ADD(@d0, INTERVAL 1 DAY), 2),
(86, 'PENDING', 125000, 0, 15000, NULL, 1, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '20:15:00'), NULL, NULL, NULL, 'Nguyễn Văn An', '0901000001', 'Nguyễn Văn An', '0901000001', '12 Nguyễn Văn Lượng', 1, 1, NULL, NULL, DATE_ADD(@d0, INTERVAL 0 DAY), 2, NULL, NULL),
(87, 'PENDING_PAYMENT', 326000, 0, 20000, 'Gọi trước khi tới giúp em', 1, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '21:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL 0 DAY), '08:51:00'), NULL, NULL, 'Bùi Quốc Minh', '0901000007', 'Bùi Quốc Minh', '0901000007', '56 Lê Văn Thọ', 2, 14, NULL, NULL, DATE_ADD(@d0, INTERVAL 0 DAY), 1, NULL, NULL),
(88, 'PENDING', 216000, 0, 0, 'Chiều em mang đồ qua tiệm', 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL 0 DAY), '06:55:00'), NULL, NULL, NULL, 'Tạ Minh Yến', '0901000016', 'Tạ Minh Yến', '0901000016', '250 Lê Quang Định', 6, 23, NULL, NULL, NULL, NULL, NULL, NULL),
(89, 'PENDING', 322000, 0, 20000, NULL, 1, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL 0 DAY), '07:05:00'), NULL, NULL, NULL, 'Đỗ Ngọc Lan', '0901000006', 'Đỗ Ngọc Lan', '0901000006', '5 Nguyễn Văn Công', 5, 13, NULL, NULL, DATE_ADD(@d0, INTERVAL 1 DAY), 1, NULL, NULL),
(90, 'PENDING', 433950, 46550, 15000, NULL, 1, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL 0 DAY), '07:40:00'), NULL, NULL, NULL, 'Vũ Thảo Nhi', '0901000008', 'Vũ Thảo Nhi', '0901000008', '301 Nguyễn Kiệm', 4, 15, NULL, 1, DATE_ADD(@d0, INTERVAL 0 DAY), 3, NULL, NULL),
(91, 'PROCESSING', 210000, 0, 0, NULL, 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL 0 DAY), '08:05:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL 0 DAY), '08:05:00'), NULL, NULL, 'Lý Mỹ Quyên', '0901000010', 'Lý Mỹ Quyên', '0901000010', NULL, NULL, 17, 3, NULL, NULL, NULL, NULL, NULL),
(92, 'PENDING', 102500, 0, 20000, 'Để ở bảo vệ chung cư nếu không có nhà', 1, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL 0 DAY), '08:15:00'), NULL, NULL, NULL, 'Mai Anh Tuấn', '0901000013', 'Mai Anh Tuấn', '0901000013', '140 Nguyễn Văn Bảo', 2, 20, NULL, NULL, DATE_ADD(@d0, INTERVAL 1 DAY), 2, NULL, NULL),
(93, 'PENDING_PAYMENT', 106000, 0, 0, NULL, 0, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL 0 DAY), '08:20:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL 0 DAY), '08:20:00'), NULL, NULL, 'Anh Quang', '0945667788', 'Anh Quang', '0945667788', NULL, NULL, NULL, 3, NULL, NULL, NULL, NULL, NULL),
(94, 'PENDING', 45000, 0, 15000, 'Không dùng nước xả quá thơm', 1, 0, TIMESTAMP(DATE_ADD(@d0, INTERVAL 0 DAY), '08:50:00'), NULL, NULL, NULL, 'Lê Minh Chi', '0901000003', 'Lê Minh Chi', '0901000003', '88 Lê Đức Thọ', 1, 6, NULL, NULL, DATE_ADD(@d0, INTERVAL 2 DAY), 1, NULL, NULL);

INSERT INTO order_detail (id, order_id, service_id, quantity, unit_price, item_condition) VALUES
(1, 1, 1, 3.9, 15000, NULL),
(2, 1, 3, 2, 80000, 'Hơi phai màu'),
(3, 2, 103, 5.7, 15000, NULL),
(4, 3, 103, 15.4, 15000, NULL),
(5, 3, 136, 1, 20000, NULL),
(6, 4, 105, 2, 50000, NULL),
(7, 5, 103, 13.4, 15000, NULL),
(8, 5, 104, 3, 50000, NULL),
(9, 5, 134, 1, 60000, 'Hơi phai màu'),
(10, 6, 101, 2.6, 15000, NULL),
(11, 7, 103, 14.4, 15000, NULL),
(12, 7, 101, 2.6, 15000, NULL),
(13, 7, 116, 4, 50000, NULL),
(14, 7, 128, 3, 120000, NULL),
(15, 8, 129, 2, 50000, NULL),
(16, 8, 104, 4, 50000, NULL),
(17, 9, 103, 11.6, 15000, NULL),
(18, 9, 132, 4, 30000, NULL),
(19, 9, 110, 3, 30000, NULL),
(20, 10, 101, 4.8, 15000, NULL),
(21, 10, 3, 1, 80000, NULL),
(22, 11, 103, 5.5, 15000, NULL),
(23, 11, 2, 4, 50000, NULL),
(24, 12, 101, 6.9, 15000, NULL),
(25, 12, 116, 1, 50000, NULL),
(26, 13, 1, 14.6, 15000, NULL),
(27, 14, 105, 2, 50000, NULL),
(28, 15, 102, 7.7, 20000, NULL),
(29, 15, 1, 1.9, 15000, NULL),
(30, 16, 101, 4.7, 15000, NULL),
(31, 16, 113, 1, 30000, NULL),
(32, 17, 101, 5.8, 15000, NULL),
(33, 17, 138, 1, 90000, NULL),
(34, 18, 1, 3.9, 15000, NULL),
(35, 18, 3, 3, 80000, NULL),
(36, 19, 103, 6.8, 15000, NULL),
(37, 20, 101, 7.9, 15000, NULL),
(38, 20, 102, 3, 20000, NULL),
(39, 20, 132, 1, 30000, NULL),
(40, 21, 103, 13, 15000, NULL),
(41, 21, 136, 2, 20000, NULL),
(42, 22, 1, 4.5, 15000, NULL),
(43, 22, 113, 1, 30000, NULL),
(44, 23, 101, 2.9, 15000, NULL),
(45, 23, 1, 1.8, 15000, NULL),
(46, 23, 129, 3, 50000, NULL),
(47, 24, 103, 7.7, 15000, NULL),
(48, 24, 105, 3, 50000, NULL),
(49, 25, 2, 2, 50000, NULL),
(50, 26, 102, 3.5, 20000, NULL),
(51, 27, 101, 4.1, 15000, NULL),
(52, 27, 134, 2, 60000, NULL),
(53, 28, 101, 13.1, 15000, NULL),
(54, 28, 105, 3, 50000, NULL),
(55, 29, 103, 4.3, 15000, NULL),
(56, 29, 101, 3.4, 15000, NULL),
(57, 29, 6, 1, 10000, 'Có vết dầu nhỏ'),
(58, 30, 3, 2, 80000, NULL),
(59, 30, 132, 1, 30000, 'Đế giày bám bùn'),
(60, 31, 126, 4, 90000, NULL),
(61, 31, 129, 2, 50000, NULL),
(62, 31, 6, 1, 10000, NULL),
(63, 32, 102, 8.4, 20000, NULL),
(64, 32, 134, 2, 60000, NULL),
(65, 33, 1, 5.5, 15000, NULL),
(66, 33, 113, 1, 30000, NULL),
(67, 34, 1, 7.7, 15000, NULL),
(68, 35, 101, 11.4, 15000, NULL),
(69, 35, 126, 2, 90000, NULL),
(70, 36, 102, 8.3, 20000, NULL),
(71, 37, 132, 2, 30000, NULL),
(72, 37, 105, 3, 50000, 'Sứt chỉ nhẹ'),
(73, 38, 103, 7.1, 15000, NULL),
(74, 39, 102, 4, 20000, NULL),
(75, 39, 111, 1.9, 35000, NULL),
(76, 39, 122, 1, 60000, 'Có vết dầu nhỏ'),
(77, 39, 134, 4, 60000, NULL),
(78, 40, 1, 11.3, 15000, NULL),
(79, 40, 2, 2, 50000, NULL),
(80, 41, 103, 3, 15000, NULL),
(81, 41, 116, 1, 50000, NULL),
(82, 42, 103, 14.5, 15000, NULL),
(83, 43, 103, 7.7, 15000, NULL),
(84, 44, 101, 2.8, 15000, NULL),
(85, 44, 122, 3, 60000, NULL),
(86, 45, 122, 2, 60000, 'Hơi phai màu'),
(87, 46, 103, 3.3, 15000, NULL),
(88, 46, 126, 2, 90000, 'Ố vàng cổ áo'),
(89, 47, 2, 2, 50000, NULL),
(90, 47, 110, 2, 30000, 'Sứt chỉ nhẹ'),
(91, 48, 102, 6.5, 20000, NULL),
(92, 49, 101, 7.1, 15000, NULL),
(93, 49, 138, 2, 90000, NULL),
(94, 50, 101, 4, 15000, NULL),
(95, 50, 1, 3.9, 15000, NULL),
(96, 50, 129, 1, 50000, NULL),
(97, 51, 1, 3.7, 15000, NULL),
(98, 52, 103, 2.5, 15000, NULL),
(99, 52, 101, 3.9, 15000, NULL),
(100, 52, 127, 3, 35000, NULL),
(101, 53, 103, 6.5, 15000, NULL),
(102, 54, 103, 8.3, 15000, NULL),
(103, 55, 103, 4.7, 15000, NULL),
(104, 55, 132, 1, 30000, NULL),
(105, 55, 2, 1, 50000, 'Ố vàng cổ áo'),
(106, 56, 103, 7.4, 15000, NULL),
(107, 56, 128, 3, 120000, NULL),
(108, 56, 132, 2, 30000, NULL),
(109, 57, 101, 7.9, 15000, NULL),
(110, 58, 103, 4.1, 15000, NULL),
(111, 58, 3, 2, 80000, NULL),
(112, 58, 110, 2, 30000, NULL),
(113, 59, 102, 7.9, 20000, NULL),
(114, 60, 103, 8.1, 15000, NULL),
(115, 60, 129, 2, 50000, 'Hơi phai màu'),
(116, 60, 127, 2, 35000, NULL),
(117, 61, 104, 4, 50000, NULL),
(118, 61, 2, 1, 50000, NULL),
(119, 62, 103, 3.1, 15000, NULL),
(120, 62, 101, 1.9, 15000, NULL),
(121, 62, 127, 1, 35000, NULL),
(122, 63, 1, 4.2, 15000, NULL),
(123, 64, 126, 1, 90000, NULL),
(124, 64, 134, 2, 60000, 'Có vết dầu nhỏ'),
(125, 65, 103, 7.9, 15000, NULL),
(126, 65, 1, 1.6, 15000, NULL),
(127, 65, 116, 2, 50000, NULL),
(128, 65, 129, 1, 50000, NULL),
(129, 66, 101, 7.2, 15000, NULL),
(130, 67, 103, 15.6, 15000, NULL),
(131, 68, 102, 7.9, 20000, NULL),
(132, 68, 103, 2.9, 15000, NULL),
(133, 68, 113, 3, 30000, NULL),
(134, 68, 126, 1, 90000, 'Có vết dầu nhỏ'),
(135, 69, 1, 4.7, 15000, NULL),
(136, 69, 110, 3, 30000, NULL),
(137, 70, 1, 8.4, 15000, NULL),
(138, 70, 103, 3.6, 15000, NULL),
(139, 70, 134, 1, 60000, NULL),
(140, 71, 103, 8.3, 15000, NULL),
(141, 71, 136, 2, 20000, NULL),
(142, 71, 104, 2, 50000, NULL),
(143, 72, 101, 7.5, 15000, NULL),
(144, 72, 6, 1, 10000, NULL),
(145, 73, 103, 3.9, 15000, NULL),
(146, 74, 103, 3.3, 15000, NULL),
(147, 75, 103, 4.4, 15000, NULL),
(148, 75, 132, 2, 30000, NULL),
(149, 76, 6, 3, 10000, NULL),
(150, 77, 1, 3, 15000, NULL),
(151, 77, 136, 4, 20000, NULL),
(152, 77, 138, 1, 90000, NULL),
(153, 78, 1, 4.9, 15000, NULL),
(154, 78, 101, 3.8, 15000, NULL),
(155, 78, 116, 4, 50000, NULL),
(156, 79, 138, 4, 90000, NULL),
(157, 80, 102, 4.4, 20000, NULL),
(158, 80, 6, 4, 10000, NULL),
(159, 81, 110, 2, 30000, NULL),
(160, 82, 1, 3.9, 15000, NULL),
(161, 83, 134, 1, 60000, 'Hơi phai màu'),
(162, 84, 3, 1, 80000, NULL),
(163, 84, 6, 2, 10000, NULL),
(164, 85, 103, 2.6, 15000, NULL),
(165, 85, 119, 2, 30000, NULL),
(166, 86, 102, 4.3, 20000, NULL),
(167, 86, 103, 1.6, 15000, NULL),
(168, 87, 102, 3.3, 20000, NULL),
(169, 87, 128, 2, 120000, 'Ố vàng cổ áo'),
(170, 88, 102, 5, 20000, NULL),
(171, 88, 1, 2.4, 15000, NULL),
(172, 88, 3, 1, 80000, NULL),
(173, 89, 102, 6.1, 20000, NULL),
(174, 89, 138, 2, 90000, NULL),
(175, 90, 1, 11.7, 15000, NULL),
(176, 90, 136, 1, 20000, 'Có vết dầu nhỏ'),
(177, 90, 138, 3, 90000, NULL),
(178, 91, 128, 1, 120000, NULL),
(179, 91, 126, 1, 90000, NULL),
(180, 92, 1, 5.5, 15000, NULL),
(181, 93, 102, 5.3, 20000, NULL),
(182, 94, 132, 1, 30000, NULL);

-- Ảnh chụp lúc kiểm đồ tại quầy.
INSERT INTO order_image (id, order_id, img_url, note, created_at) VALUES
(1, 2, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 'Áo trắng bị ố cổ, đã báo khách', TIMESTAMP(DATE_ADD(@d0, INTERVAL -77 DAY), '08:25:00')),
(2, 2, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 'Có 1 áo bị sứt chỉ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -77 DAY), '08:26:00')),
(3, 4, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 'Áo vest có vết bẩn tay áo', TIMESTAMP(DATE_ADD(@d0, INTERVAL -76 DAY), '14:07:00')),
(4, 4, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 'Áo trắng bị ố cổ, đã báo khách', TIMESTAMP(DATE_ADD(@d0, INTERVAL -76 DAY), '14:08:00')),
(5, 3, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', 'Có 1 áo bị sứt chỉ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -76 DAY), '16:47:00')),
(6, 7, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 'Đồ màu, giặt riêng', TIMESTAMP(DATE_ADD(@d0, INTERVAL -72 DAY), '20:00:00')),
(7, 9, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', NULL, TIMESTAMP(DATE_ADD(@d0, INTERVAL -70 DAY), '15:14:00')),
(8, 8, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 'Ảnh tổng thể túi đồ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -70 DAY), '15:34:00')),
(9, 8, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', 'Áo trắng bị ố cổ, đã báo khách', TIMESTAMP(DATE_ADD(@d0, INTERVAL -70 DAY), '15:35:00')),
(10, 11, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', 'Áo trắng bị ố cổ, đã báo khách', TIMESTAMP(DATE_ADD(@d0, INTERVAL -69 DAY), '15:52:00')),
(11, 11, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 'Có 1 áo bị sứt chỉ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -69 DAY), '15:53:00')),
(12, 12, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', NULL, TIMESTAMP(DATE_ADD(@d0, INTERVAL -69 DAY), '18:10:00')),
(13, 13, 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600', 'Ảnh tổng thể túi đồ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -66 DAY), '08:46:00')),
(14, 14, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 'Có 1 áo bị sứt chỉ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -66 DAY), '12:32:00')),
(15, 17, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 'Ảnh tổng thể túi đồ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -65 DAY), '19:12:00')),
(16, 16, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 'Ảnh tổng thể túi đồ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -64 DAY), '16:39:00')),
(17, 16, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 'Có 1 áo bị sứt chỉ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -64 DAY), '16:40:00')),
(18, 18, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 'Có 1 áo bị sứt chỉ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -64 DAY), '18:00:00')),
(19, 18, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 'Đồ màu, giặt riêng', TIMESTAMP(DATE_ADD(@d0, INTERVAL -64 DAY), '18:01:00')),
(20, 21, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', NULL, TIMESTAMP(DATE_ADD(@d0, INTERVAL -61 DAY), '08:42:00')),
(21, 20, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 'Có 1 áo bị sứt chỉ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -61 DAY), '09:58:00')),
(22, 20, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 'Áo vest có vết bẩn tay áo', TIMESTAMP(DATE_ADD(@d0, INTERVAL -61 DAY), '09:59:00')),
(23, 23, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 'Có 1 áo bị sứt chỉ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -58 DAY), '19:01:00')),
(24, 24, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', NULL, TIMESTAMP(DATE_ADD(@d0, INTERVAL -56 DAY), '16:58:00')),
(25, 26, 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600', 'Áo trắng bị ố cổ, đã báo khách', TIMESTAMP(DATE_ADD(@d0, INTERVAL -54 DAY), '13:17:00')),
(26, 26, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', NULL, TIMESTAMP(DATE_ADD(@d0, INTERVAL -54 DAY), '13:18:00')),
(27, 28, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 'Áo trắng bị ố cổ, đã báo khách', TIMESTAMP(DATE_ADD(@d0, INTERVAL -51 DAY), '11:02:00')),
(28, 29, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', 'Đồ màu, giặt riêng', TIMESTAMP(DATE_ADD(@d0, INTERVAL -49 DAY), '10:22:00')),
(29, 30, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 'Áo vest có vết bẩn tay áo', TIMESTAMP(DATE_ADD(@d0, INTERVAL -49 DAY), '16:35:00')),
(30, 33, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 'Có 1 áo bị sứt chỉ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -47 DAY), '16:44:00')),
(31, 34, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', 'Áo trắng bị ố cổ, đã báo khách', TIMESTAMP(DATE_ADD(@d0, INTERVAL -45 DAY), '15:42:00')),
(32, 37, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', 'Có 1 áo bị sứt chỉ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -43 DAY), '16:01:00')),
(33, 38, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 'Áo vest có vết bẩn tay áo', TIMESTAMP(DATE_ADD(@d0, INTERVAL -42 DAY), '19:17:00')),
(34, 38, 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600', 'Có 1 áo bị sứt chỉ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -42 DAY), '19:18:00')),
(35, 39, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 'Áo trắng bị ố cổ, đã báo khách', TIMESTAMP(DATE_ADD(@d0, INTERVAL -41 DAY), '16:34:00')),
(36, 40, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 'Đồ màu, giặt riêng', TIMESTAMP(DATE_ADD(@d0, INTERVAL -40 DAY), '16:13:00')),
(37, 43, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', 'Có 1 áo bị sứt chỉ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -39 DAY), '15:10:00')),
(38, 43, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', NULL, TIMESTAMP(DATE_ADD(@d0, INTERVAL -39 DAY), '15:11:00')),
(39, 42, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', NULL, TIMESTAMP(DATE_ADD(@d0, INTERVAL -38 DAY), '08:21:00')),
(40, 45, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 'Áo vest có vết bẩn tay áo', TIMESTAMP(DATE_ADD(@d0, INTERVAL -38 DAY), '13:04:00')),
(41, 48, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 'Đồ màu, giặt riêng', TIMESTAMP(DATE_ADD(@d0, INTERVAL -34 DAY), '16:27:00')),
(42, 50, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 'Đồ màu, giặt riêng', TIMESTAMP(DATE_ADD(@d0, INTERVAL -30 DAY), '18:17:00')),
(43, 52, 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600', 'Đồ màu, giặt riêng', TIMESTAMP(DATE_ADD(@d0, INTERVAL -28 DAY), '19:53:00')),
(44, 55, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', 'Áo trắng bị ố cổ, đã báo khách', TIMESTAMP(DATE_ADD(@d0, INTERVAL -25 DAY), '19:13:00')),
(45, 55, 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600', 'Có 1 áo bị sứt chỉ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -25 DAY), '19:14:00')),
(46, 59, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', NULL, TIMESTAMP(DATE_ADD(@d0, INTERVAL -19 DAY), '16:23:00')),
(47, 60, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 'Đồ màu, giặt riêng', TIMESTAMP(DATE_ADD(@d0, INTERVAL -18 DAY), '08:27:00')),
(48, 60, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 'Áo vest có vết bẩn tay áo', TIMESTAMP(DATE_ADD(@d0, INTERVAL -18 DAY), '08:28:00')),
(49, 61, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 'Áo trắng bị ố cổ, đã báo khách', TIMESTAMP(DATE_ADD(@d0, INTERVAL -18 DAY), '09:29:00')),
(50, 62, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', 'Có 1 áo bị sứt chỉ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -16 DAY), '17:06:00')),
(51, 62, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 'Áo vest có vết bẩn tay áo', TIMESTAMP(DATE_ADD(@d0, INTERVAL -16 DAY), '17:07:00')),
(52, 64, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', 'Đồ màu, giặt riêng', TIMESTAMP(DATE_ADD(@d0, INTERVAL -14 DAY), '10:22:00')),
(53, 67, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', NULL, TIMESTAMP(DATE_ADD(@d0, INTERVAL -10 DAY), '09:42:00')),
(54, 68, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', 'Đồ màu, giặt riêng', TIMESTAMP(DATE_ADD(@d0, INTERVAL -9 DAY), '17:41:00')),
(55, 68, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 'Áo trắng bị ố cổ, đã báo khách', TIMESTAMP(DATE_ADD(@d0, INTERVAL -9 DAY), '17:42:00')),
(56, 69, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 'Có 1 áo bị sứt chỉ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -8 DAY), '08:08:00')),
(57, 72, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', NULL, TIMESTAMP(DATE_ADD(@d0, INTERVAL -5 DAY), '10:11:00')),
(58, 72, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', NULL, TIMESTAMP(DATE_ADD(@d0, INTERVAL -5 DAY), '10:12:00')),
(59, 74, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 'Ảnh tổng thể túi đồ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -4 DAY), '09:37:00')),
(60, 74, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 'Áo vest có vết bẩn tay áo', TIMESTAMP(DATE_ADD(@d0, INTERVAL -4 DAY), '09:38:00')),
(61, 75, 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600', 'Ảnh tổng thể túi đồ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -3 DAY), '08:33:00')),
(62, 76, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', NULL, TIMESTAMP(DATE_ADD(@d0, INTERVAL -3 DAY), '10:11:00')),
(63, 78, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', 'Ảnh tổng thể túi đồ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -3 DAY), '15:42:00')),
(64, 78, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 'Áo trắng bị ố cổ, đã báo khách', TIMESTAMP(DATE_ADD(@d0, INTERVAL -3 DAY), '15:43:00')),
(65, 81, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 'Áo vest có vết bẩn tay áo', TIMESTAMP(DATE_ADD(@d0, INTERVAL -2 DAY), '09:37:00')),
(66, 82, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 'Đồ màu, giặt riêng', TIMESTAMP(DATE_ADD(@d0, INTERVAL -2 DAY), '09:37:00')),
(67, 82, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 'Đồ màu, giặt riêng', TIMESTAMP(DATE_ADD(@d0, INTERVAL -2 DAY), '09:38:00')),
(68, 83, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', NULL, TIMESTAMP(DATE_ADD(@d0, INTERVAL -2 DAY), '15:46:00')),
(69, 85, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', NULL, TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '09:23:00')),
(70, 84, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', NULL, TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '17:22:00')),
(71, 84, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', 'Áo vest có vết bẩn tay áo', TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '17:23:00')),
(72, 91, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 'Ảnh tổng thể túi đồ', TIMESTAMP(DATE_ADD(@d0, INTERVAL 0 DAY), '08:12:00')),
(73, 91, 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600', 'Áo trắng bị ố cổ, đã báo khách', TIMESTAMP(DATE_ADD(@d0, INTERVAL 0 DAY), '08:13:00'));

-- =========================================================
-- 5. THANH TOÁN (chỉ đơn Hoàn tất; PayOS có mã giao dịch)
-- =========================================================

INSERT INTO payment (id, order_id, amount, payment_date, status, transaction_id, payment_method_id) VALUES
(1, 2, 110500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -76 DAY), '10:40:00'), 'SUCCESS', '2599695', 2),
(2, 1, 238500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -74 DAY), '17:40:00'), 'SUCCESS', NULL, 1),
(3, 4, 100000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -72 DAY), '08:40:00'), 'SUCCESS', NULL, 1),
(4, 3, 253350, TIMESTAMP(DATE_ADD(@d0, INTERVAL -72 DAY), '14:40:00'), 'SUCCESS', '3567280', 2),
(5, 6, 39000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -71 DAY), '11:45:00'), 'SUCCESS', NULL, 1),
(6, 5, 379350, TIMESTAMP(DATE_ADD(@d0, INTERVAL -70 DAY), '15:15:00'), 'SUCCESS', NULL, 1),
(7, 7, 722750, TIMESTAMP(DATE_ADD(@d0, INTERVAL -68 DAY), '14:47:00'), 'SUCCESS', NULL, 1),
(8, 10, 167000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -68 DAY), '18:52:00'), 'SUCCESS', NULL, 1),
(9, 8, 330000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -67 DAY), '19:04:00'), 'SUCCESS', NULL, 1),
(10, 9, 356400, TIMESTAMP(DATE_ADD(@d0, INTERVAL -67 DAY), '19:09:00'), 'SUCCESS', NULL, 1),
(11, 11, 302500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -66 DAY), '15:04:00'), 'SUCCESS', NULL, 1),
(12, 13, 236150, TIMESTAMP(DATE_ADD(@d0, INTERVAL -65 DAY), '18:56:00'), 'SUCCESS', NULL, 1),
(13, 12, 153500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -63 DAY), '12:45:00'), 'SUCCESS', NULL, 1),
(14, 14, 115000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -63 DAY), '19:07:00'), 'SUCCESS', NULL, 1),
(15, 17, 192000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -62 DAY), '18:55:00'), 'SUCCESS', NULL, 1),
(16, 18, 318500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -61 DAY), '14:45:00'), 'SUCCESS', NULL, 1),
(17, 19, 152000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -59 DAY), '18:42:00'), 'SUCCESS', NULL, 1),
(18, 16, 130500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -59 DAY), '19:07:00'), 'SUCCESS', NULL, 1),
(19, 20, 212650, TIMESTAMP(DATE_ADD(@d0, INTERVAL -58 DAY), '16:06:00'), 'SUCCESS', NULL, 1),
(20, 21, 231500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -58 DAY), '19:11:00'), 'SUCCESS', NULL, 1),
(21, 23, 270500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -55 DAY), '19:15:00'), 'SUCCESS', NULL, 1),
(22, 24, 305500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -53 DAY), '18:57:00'), 'SUCCESS', '24157651', 2),
(23, 22, 127500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -53 DAY), '19:00:00'), 'SUCCESS', '22658268', 2),
(24, 26, 70000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -53 DAY), '19:07:00'), 'SUCCESS', NULL, 1),
(25, 25, 100000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -51 DAY), '12:00:00'), 'SUCCESS', '25881504', 2),
(26, 27, 181500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -51 DAY), '17:22:00'), 'SUCCESS', NULL, 1),
(27, 28, 341850, TIMESTAMP(DATE_ADD(@d0, INTERVAL -48 DAY), '18:59:00'), 'SUCCESS', NULL, 1),
(28, 29, 125500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -47 DAY), '18:02:00'), 'SUCCESS', NULL, 1),
(29, 30, 205000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -45 DAY), '16:10:00'), 'SUCCESS', NULL, 1),
(30, 31, 470000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -44 DAY), '08:20:00'), 'SUCCESS', '31735423', 2),
(31, 34, 165500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -44 DAY), '18:52:00'), 'SUCCESS', NULL, 1),
(32, 32, 308000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -43 DAY), '18:55:00'), 'SUCCESS', '32936318', 2),
(33, 35, 330900, TIMESTAMP(DATE_ADD(@d0, INTERVAL -41 DAY), '14:39:00'), 'SUCCESS', '35464890', 2),
(34, 38, 121500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -41 DAY), '19:03:00'), 'SUCCESS', NULL, 1),
(35, 36, 166000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -40 DAY), '10:45:00'), 'SUCCESS', '36208888', 2),
(36, 33, 127500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -40 DAY), '17:20:00'), 'SUCCESS', '33529657', 2),
(37, 37, 260000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -39 DAY), '19:10:00'), 'SUCCESS', '37165693', 2),
(38, 40, 282550, TIMESTAMP(DATE_ADD(@d0, INTERVAL -38 DAY), '18:31:00'), 'SUCCESS', '40835871', 2),
(39, 39, 476500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -38 DAY), '18:36:00'), 'SUCCESS', '39439834', 2),
(40, 42, 225750, TIMESTAMP(DATE_ADD(@d0, INTERVAL -37 DAY), '14:49:00'), 'SUCCESS', '42783480', 2),
(41, 43, 115500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -35 DAY), '13:10:00'), 'SUCCESS', NULL, 1),
(42, 41, 115000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -35 DAY), '19:21:00'), 'SUCCESS', NULL, 1),
(43, 44, 242000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -34 DAY), '13:10:00'), 'SUCCESS', NULL, 1),
(44, 45, 140000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -34 DAY), '19:31:00'), 'SUCCESS', NULL, 1),
(45, 48, 145000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -32 DAY), '11:15:00'), 'SUCCESS', '48437321', 2),
(46, 49, 336500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -29 DAY), '19:03:00'), 'SUCCESS', '49324221', 2),
(47, 51, 80500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -27 DAY), '08:00:00'), 'SUCCESS', NULL, 1),
(48, 50, 168500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -26 DAY), '12:00:00'), 'SUCCESS', '50973894', 2),
(49, 53, 137500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -25 DAY), '19:03:00'), 'SUCCESS', '53994259', 2),
(50, 54, 139500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -23 DAY), '18:25:00'), 'SUCCESS', '54891604', 2),
(51, 52, 201000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -22 DAY), '12:45:00'), 'SUCCESS', NULL, 1),
(52, 55, 170500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -22 DAY), '19:10:00'), 'SUCCESS', NULL, 1),
(53, 58, 281500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -19 DAY), '18:00:00'), 'SUCCESS', '58390940', 2),
(54, 56, 531000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -18 DAY), '08:20:00'), 'SUCCESS', NULL, 1),
(55, 59, 173000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -17 DAY), '10:45:00'), 'SUCCESS', NULL, 1),
(56, 60, 331500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -15 DAY), '14:36:00'), 'SUCCESS', NULL, 1),
(57, 61, 270000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -15 DAY), '19:01:00'), 'SUCCESS', NULL, 1),
(58, 62, 135000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -12 DAY), '18:58:00'), 'SUCCESS', '62476490', 2),
(59, 65, 292500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -11 DAY), '17:05:00'), 'SUCCESS', NULL, 1),
(60, 64, 230000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -10 DAY), '14:38:00'), 'SUCCESS', NULL, 1),
(61, 66, 138000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -9 DAY), '18:53:00'), 'SUCCESS', NULL, 1),
(62, 67, 240600, TIMESTAMP(DATE_ADD(@d0, INTERVAL -8 DAY), '15:00:00'), 'SUCCESS', NULL, 1),
(63, 69, 160500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -4 DAY), '17:10:00'), 'SUCCESS', '69991976', 2),
(64, 68, 343350, TIMESTAMP(DATE_ADD(@d0, INTERVAL -4 DAY), '17:42:00'), 'SUCCESS', '68971165', 2),
(65, 70, 236000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -3 DAY), '19:11:00'), 'SUCCESS', '70338909', 2),
(66, 74, 49500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -2 DAY), '15:30:00'), 'SUCCESS', NULL, 1),
(67, 72, 152500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -2 DAY), '18:24:00'), 'SUCCESS', NULL, 1),
(68, 73, 58500, TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '14:20:00'), 'SUCCESS', NULL, 1),
(69, 79, 360000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '15:30:00'), 'SUCCESS', '79608100', 2),
(70, 75, 141000, TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '16:29:00'), 'SUCCESS', NULL, 1),
(71, 81, 60000, TIMESTAMP(DATE_ADD(@d0, INTERVAL 0 DAY), '08:30:00'), 'SUCCESS', NULL, 1),
(72, 82, 58500, TIMESTAMP(DATE_ADD(@d0, INTERVAL 0 DAY), '08:30:00'), 'SUCCESS', '82890369', 2);

-- =========================================================
-- 6. PHÂN CÔNG GIAO NHẬN VÀ ẢNH GIAO NHẬN
-- ASSIGNED hôm nay / ngày mai: shipper đăng nhập là thấy việc. FAILED: lượt giao / lấy hụt.
-- =========================================================

INSERT INTO delivery_assignment (id, expected_delivery_date, delivered_at, delivery_status, assignment_type, order_id, delivery_staff_id, delivery_session_id, delivery_area_id) VALUES
(1, DATE_ADD(@d0, INTERVAL -78 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -78 DAY), '14:43:00'), 'DELIVERED', 'PICKUP', 1, 10, 2, 2),
(2, DATE_ADD(@d0, INTERVAL -78 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -78 DAY), '18:46:00'), 'DELIVERED', 'PICKUP', 2, 4, 3, 6),
(3, DATE_ADD(@d0, INTERVAL -76 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -76 DAY), '15:11:00'), 'DELIVERED', 'PICKUP', 3, 4, 2, 2),
(4, DATE_ADD(@d0, INTERVAL -74 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -74 DAY), '08:50:00'), 'DELIVERED', 'PICKUP', 5, 10, 1, 4),
(5, DATE_ADD(@d0, INTERVAL -72 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -72 DAY), '14:42:00'), 'DELIVERED', 'RETURN', 3, 10, 2, 2),
(6, DATE_ADD(@d0, INTERVAL -72 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -72 DAY), '18:55:00'), 'DELIVERED', 'PICKUP', 7, 10, 3, 1),
(7, DATE_ADD(@d0, INTERVAL -70 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -70 DAY), '15:15:00'), 'DELIVERED', 'RETURN', 5, 4, 2, 4),
(8, DATE_ADD(@d0, INTERVAL -70 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -70 DAY), '14:43:00'), 'DELIVERED', 'PICKUP', 8, 10, 2, 4),
(9, DATE_ADD(@d0, INTERVAL -70 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -70 DAY), '14:31:00'), 'DELIVERED', 'PICKUP', 9, 4, 2, 4),
(10, DATE_ADD(@d0, INTERVAL -70 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -70 DAY), '15:20:00'), 'DELIVERED', 'PICKUP', 10, 4, 2, 4),
(11, DATE_ADD(@d0, INTERVAL -68 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -68 DAY), '14:47:00'), 'DELIVERED', 'RETURN', 7, 10, 2, 1),
(12, DATE_ADD(@d0, INTERVAL -68 DAY), NULL, 'FAILED', 'PICKUP', 13, 10, 3, 6),
(13, DATE_ADD(@d0, INTERVAL -67 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -67 DAY), '19:04:00'), 'DELIVERED', 'RETURN', 8, 10, 3, 4),
(14, DATE_ADD(@d0, INTERVAL -67 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -67 DAY), '19:09:00'), 'DELIVERED', 'RETURN', 9, 4, 3, 4),
(15, DATE_ADD(@d0, INTERVAL -67 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -67 DAY), '18:46:00'), 'DELIVERED', 'PICKUP', 13, 10, 3, 6),
(16, DATE_ADD(@d0, INTERVAL -66 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -66 DAY), '15:04:00'), 'DELIVERED', 'RETURN', 11, 4, 2, 5),
(17, DATE_ADD(@d0, INTERVAL -66 DAY), NULL, 'FAILED', 'RETURN', 13, 10, 3, 6),
(18, DATE_ADD(@d0, INTERVAL -65 DAY), NULL, 'FAILED', 'PICKUP', 16, 4, 2, 4),
(19, DATE_ADD(@d0, INTERVAL -65 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -65 DAY), '18:56:00'), 'DELIVERED', 'RETURN', 13, 4, 3, 6),
(20, DATE_ADD(@d0, INTERVAL -64 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -64 DAY), '14:46:00'), 'DELIVERED', 'PICKUP', 16, 4, 2, 4),
(21, DATE_ADD(@d0, INTERVAL -63 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -63 DAY), '19:07:00'), 'DELIVERED', 'RETURN', 14, 10, 3, 1),
(22, DATE_ADD(@d0, INTERVAL -62 DAY), NULL, 'FAILED', 'PICKUP', 19, 4, 2, 6),
(23, DATE_ADD(@d0, INTERVAL -62 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -62 DAY), '18:55:00'), 'DELIVERED', 'RETURN', 17, 10, 3, 4),
(24, DATE_ADD(@d0, INTERVAL -61 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -61 DAY), '09:10:00'), 'DELIVERED', 'PICKUP', 20, 4, 1, 6),
(25, DATE_ADD(@d0, INTERVAL -61 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -61 DAY), '14:45:00'), 'DELIVERED', 'RETURN', 18, 10, 2, 5),
(26, DATE_ADD(@d0, INTERVAL -61 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -61 DAY), '14:59:00'), 'DELIVERED', 'PICKUP', 19, 10, 2, 6),
(27, DATE_ADD(@d0, INTERVAL -60 DAY), NULL, 'FAILED', 'RETURN', 19, 4, 3, 6),
(28, DATE_ADD(@d0, INTERVAL -59 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -59 DAY), '15:05:00'), 'DELIVERED', 'PICKUP', 22, 10, 2, 4),
(29, DATE_ADD(@d0, INTERVAL -59 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -59 DAY), '19:07:00'), 'DELIVERED', 'RETURN', 16, 10, 3, 4),
(30, DATE_ADD(@d0, INTERVAL -59 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -59 DAY), '18:42:00'), 'DELIVERED', 'RETURN', 19, 4, 3, 6),
(31, DATE_ADD(@d0, INTERVAL -58 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -58 DAY), '19:11:00'), 'DELIVERED', 'RETURN', 21, 10, 3, 5),
(32, DATE_ADD(@d0, INTERVAL -58 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -58 DAY), '18:25:00'), 'DELIVERED', 'PICKUP', 23, 10, 3, 6),
(33, DATE_ADD(@d0, INTERVAL -56 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -56 DAY), '15:15:00'), 'DELIVERED', 'PICKUP', 24, 4, 2, 2),
(34, DATE_ADD(@d0, INTERVAL -55 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -55 DAY), '19:15:00'), 'DELIVERED', 'RETURN', 23, 4, 3, 6),
(35, DATE_ADD(@d0, INTERVAL -53 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -53 DAY), '19:02:00'), 'DELIVERED', 'RETURN', 22, 4, 3, 4),
(36, DATE_ADD(@d0, INTERVAL -53 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -53 DAY), '18:59:00'), 'DELIVERED', 'RETURN', 24, 10, 3, 2),
(37, DATE_ADD(@d0, INTERVAL -51 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -51 DAY), '09:21:00'), 'DELIVERED', 'PICKUP', 28, 4, 1, 4),
(38, DATE_ADD(@d0, INTERVAL -49 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -49 DAY), '15:00:00'), 'DELIVERED', 'PICKUP', 30, 10, 2, 1),
(39, DATE_ADD(@d0, INTERVAL -48 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -48 DAY), '18:59:00'), 'DELIVERED', 'RETURN', 28, 4, 3, 4),
(40, DATE_ADD(@d0, INTERVAL -47 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -47 DAY), '15:05:00'), 'DELIVERED', 'PICKUP', 33, 4, 2, 1),
(41, DATE_ADD(@d0, INTERVAL -45 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -45 DAY), '14:55:00'), 'DELIVERED', 'PICKUP', 34, 4, 2, 6),
(42, DATE_ADD(@d0, INTERVAL -44 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -44 DAY), '18:52:00'), 'DELIVERED', 'RETURN', 34, 10, 3, 6),
(43, DATE_ADD(@d0, INTERVAL -43 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -43 DAY), '14:34:00'), 'DELIVERED', 'PICKUP', 37, 10, 2, 6),
(44, DATE_ADD(@d0, INTERVAL -43 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -43 DAY), '18:57:00'), 'DELIVERED', 'RETURN', 32, 4, 3, 2),
(45, DATE_ADD(@d0, INTERVAL -41 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -41 DAY), '14:41:00'), 'DELIVERED', 'RETURN', 35, 4, 2, 1),
(46, DATE_ADD(@d0, INTERVAL -41 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -41 DAY), '15:02:00'), 'DELIVERED', 'PICKUP', 39, 10, 2, 1),
(47, DATE_ADD(@d0, INTERVAL -41 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -41 DAY), '19:03:00'), 'DELIVERED', 'RETURN', 38, 10, 3, 1),
(48, DATE_ADD(@d0, INTERVAL -40 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -40 DAY), '14:52:00'), 'DELIVERED', 'PICKUP', 40, 4, 2, 5),
(49, DATE_ADD(@d0, INTERVAL -39 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -39 DAY), '19:12:00'), 'DELIVERED', 'RETURN', 37, 8, 3, 6),
(50, DATE_ADD(@d0, INTERVAL -39 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -39 DAY), '19:25:00'), 'DELIVERED', 'PICKUP', 42, 4, 3, 1),
(51, DATE_ADD(@d0, INTERVAL -38 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -38 DAY), '14:34:00'), 'DELIVERED', 'PICKUP', 44, 8, 2, 2),
(52, DATE_ADD(@d0, INTERVAL -38 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -38 DAY), '18:38:00'), 'DELIVERED', 'RETURN', 39, 8, 3, 1),
(53, DATE_ADD(@d0, INTERVAL -38 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -38 DAY), '18:33:00'), 'DELIVERED', 'RETURN', 40, 4, 3, 5),
(54, DATE_ADD(@d0, INTERVAL -37 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -37 DAY), '14:51:00'), 'DELIVERED', 'RETURN', 42, 8, 2, 1),
(55, DATE_ADD(@d0, INTERVAL -35 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -35 DAY), '19:21:00'), 'DELIVERED', 'RETURN', 41, 4, 3, 2),
(56, DATE_ADD(@d0, INTERVAL -34 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -34 DAY), '14:46:00'), 'DELIVERED', 'PICKUP', 48, 8, 2, 4),
(57, DATE_ADD(@d0, INTERVAL -34 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -34 DAY), '19:31:00'), 'DELIVERED', 'RETURN', 45, 8, 3, 5),
(58, DATE_ADD(@d0, INTERVAL -32 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -32 DAY), '14:33:00'), 'DELIVERED', 'PICKUP', 49, 4, 2, 6),
(59, DATE_ADD(@d0, INTERVAL -29 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -29 DAY), '19:05:00'), 'DELIVERED', 'RETURN', 49, 4, 3, 6),
(60, DATE_ADD(@d0, INTERVAL -29 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -29 DAY), '18:52:00'), 'DELIVERED', 'PICKUP', 51, 4, 3, 6),
(61, DATE_ADD(@d0, INTERVAL -27 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -27 DAY), '15:08:00'), 'DELIVERED', 'PICKUP', 53, 4, 2, 2),
(62, DATE_ADD(@d0, INTERVAL -25 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -25 DAY), '19:05:00'), 'DELIVERED', 'RETURN', 53, 8, 3, 2),
(63, DATE_ADD(@d0, INTERVAL -23 DAY), NULL, 'FAILED', 'PICKUP', 57, 8, 1, 5),
(64, DATE_ADD(@d0, INTERVAL -23 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -23 DAY), '18:27:00'), 'DELIVERED', 'RETURN', 54, 4, 3, 1),
(65, DATE_ADD(@d0, INTERVAL -22 DAY), NULL, 'FAILED', 'PICKUP', 57, 8, 1, 5),
(66, DATE_ADD(@d0, INTERVAL -22 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -22 DAY), '19:10:00'), 'DELIVERED', 'RETURN', 55, 4, 3, 2),
(67, DATE_ADD(@d0, INTERVAL -19 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -19 DAY), '15:11:00'), 'DELIVERED', 'PICKUP', 59, 4, 2, 4),
(68, DATE_ADD(@d0, INTERVAL -19 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -19 DAY), '19:15:00'), 'DELIVERED', 'PICKUP', 60, 4, 3, 2),
(69, DATE_ADD(@d0, INTERVAL -15 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -15 DAY), '14:36:00'), 'DELIVERED', 'RETURN', 60, 9, 2, 2),
(70, DATE_ADD(@d0, INTERVAL -15 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -15 DAY), '19:01:00'), 'DELIVERED', 'RETURN', 61, 9, 3, 2),
(71, DATE_ADD(@d0, INTERVAL -12 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -12 DAY), '19:00:00'), 'DELIVERED', 'RETURN', 62, 4, 3, 6),
(72, DATE_ADD(@d0, INTERVAL -10 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -10 DAY), '08:28:00'), 'DELIVERED', 'PICKUP', 67, 8, 1, 4),
(73, DATE_ADD(@d0, INTERVAL -10 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -10 DAY), '14:38:00'), 'DELIVERED', 'RETURN', 64, 8, 2, 2),
(74, DATE_ADD(@d0, INTERVAL -10 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -10 DAY), '15:17:00'), 'DELIVERED', 'PICKUP', 66, 4, 2, 4),
(75, DATE_ADD(@d0, INTERVAL -9 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -9 DAY), '18:53:00'), 'DELIVERED', 'RETURN', 66, 8, 3, 4),
(76, DATE_ADD(@d0, INTERVAL -8 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -8 DAY), '15:00:00'), 'DELIVERED', 'RETURN', 67, 8, 2, 4),
(77, DATE_ADD(@d0, INTERVAL -5 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -5 DAY), '09:01:00'), 'DELIVERED', 'PICKUP', 71, 4, 1, 1),
(78, DATE_ADD(@d0, INTERVAL -5 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -5 DAY), '08:48:00'), 'DELIVERED', 'PICKUP', 72, 4, 1, 1),
(79, DATE_ADD(@d0, INTERVAL -4 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -4 DAY), '19:11:00'), 'DELIVERED', 'PICKUP', 75, 8, 3, 1),
(80, DATE_ADD(@d0, INTERVAL -3 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -3 DAY), '08:59:00'), 'DELIVERED', 'PICKUP', 76, 9, 1, 6),
(81, DATE_ADD(@d0, INTERVAL -3 DAY), NULL, 'FAILED', 'RETURN', 71, 4, 2, 1),
(82, DATE_ADD(@d0, INTERVAL -3 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -3 DAY), '14:55:00'), 'DELIVERED', 'PICKUP', 77, 4, 2, 4),
(83, DATE_ADD(@d0, INTERVAL -3 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -3 DAY), '14:55:00'), 'DELIVERED', 'PICKUP', 78, 8, 2, 5),
(84, DATE_ADD(@d0, INTERVAL -3 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -3 DAY), '19:13:00'), 'DELIVERED', 'RETURN', 70, 4, 3, 2),
(85, DATE_ADD(@d0, INTERVAL -2 DAY), NULL, 'FAILED', 'RETURN', 71, 8, 2, 1),
(86, DATE_ADD(@d0, INTERVAL -2 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -2 DAY), '14:44:00'), 'DELIVERED', 'PICKUP', 83, 8, 2, 2),
(87, DATE_ADD(@d0, INTERVAL -2 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL -2 DAY), '18:24:00'), 'DELIVERED', 'RETURN', 72, 4, 3, 1),
(88, DATE_ADD(@d0, INTERVAL -1 DAY), NULL, 'FAILED', 'RETURN', 76, 4, 2, 6),
(89, DATE_ADD(@d0, INTERVAL 0 DAY), NULL, 'DELIVERING', 'RETURN', 78, 8, 1, 5),
(90, DATE_ADD(@d0, INTERVAL 0 DAY), TIMESTAMP(DATE_ADD(@d0, INTERVAL 0 DAY), '08:51:00'), 'DELIVERED', 'PICKUP', 87, 4, 1, 2),
(91, DATE_ADD(@d0, INTERVAL 0 DAY), NULL, 'ASSIGNED', 'PICKUP', 86, 4, 2, 1),
(92, DATE_ADD(@d0, INTERVAL 0 DAY), NULL, 'ASSIGNED', 'RETURN', 77, 4, 3, 4),
(93, DATE_ADD(@d0, INTERVAL 0 DAY), NULL, 'ASSIGNED', 'PICKUP', 90, 8, 3, 4),
(94, DATE_ADD(@d0, INTERVAL 1 DAY), NULL, 'ASSIGNED', 'PICKUP', 89, 4, 1, 5),
(95, DATE_ADD(@d0, INTERVAL 1 DAY), NULL, 'ASSIGNED', 'PICKUP', 92, 9, 2, 2);

INSERT INTO delivery_image (id, img_url, delivery_assignment_id) VALUES
(1, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 1),
(2, 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600', 2),
(3, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', 3),
(4, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 4),
(5, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 5),
(6, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', 6),
(7, 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600', 7),
(8, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 8),
(9, 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600', 9),
(10, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 10),
(11, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 11),
(12, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 13),
(13, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 14),
(14, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 15),
(15, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 16),
(16, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 19),
(17, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 20),
(18, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 21),
(19, 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600', 23),
(20, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 24),
(21, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 25),
(22, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 26),
(23, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 28),
(24, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 29),
(25, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 30),
(26, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 31),
(27, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', 32),
(28, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 33),
(29, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 34),
(30, 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600', 35),
(31, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 36),
(32, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', 37),
(33, 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600', 38),
(34, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 39),
(35, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 40),
(36, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 41),
(37, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 42),
(38, 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600', 43),
(39, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 44),
(40, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 45),
(41, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', 46),
(42, 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600', 47),
(43, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 48),
(44, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 49),
(45, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 50),
(46, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', 51),
(47, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 52),
(48, 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600', 53),
(49, 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600', 54),
(50, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', 55),
(51, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 56),
(52, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 57),
(53, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', 58),
(54, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 59),
(55, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', 60),
(56, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 61),
(57, 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600', 62),
(58, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 64),
(59, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 66),
(60, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 67),
(61, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 68),
(62, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 69),
(63, 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600', 70),
(64, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 71),
(65, 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600', 72),
(66, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 73),
(67, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 74),
(68, 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600', 75),
(69, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 76),
(70, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 77),
(71, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', 78),
(72, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 79),
(73, 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600', 80),
(74, 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600', 82),
(75, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 83),
(76, 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600', 84),
(77, 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600', 86),
(78, 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600', 87),
(79, 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600', 90);

-- =========================================================
-- 7. ĐÁNH GIÁ VÀ HỖ TRỢ KHÁCH HÀNG
-- =========================================================

-- Đánh giá cuối cùng là spam, quản lý đã ẩn (hidden = 1).
INSERT INTO review (id, order_id, customer_id, rating, comment, created_at, hidden) VALUES
(1, 1, 2, 5, NULL, TIMESTAMP(DATE_ADD(@d0, INTERVAL -72 DAY), '00:01:00'), 0),
(2, 2, 13, 2, 'Áo bị nhăn, phải ủi lại', TIMESTAMP(DATE_ADD(@d0, INTERVAL -74 DAY), '09:17:00'), 0),
(3, 3, 20, 5, 'Giặt kỹ, áo trắng hết ố cổ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -72 DAY), '18:14:00'), 0),
(4, 6, 19, 5, 'Đồ sạch, thơm, gấp gọn gàng', TIMESTAMP(DATE_ADD(@d0, INTERVAL -71 DAY), '18:51:00'), 0),
(5, 7, 19, 4, NULL, TIMESTAMP(DATE_ADD(@d0, INTERVAL -66 DAY), '05:51:00'), 0),
(6, 10, 21, 2, 'Áo bị nhăn, phải ủi lại', TIMESTAMP(DATE_ADD(@d0, INTERVAL -67 DAY), '01:25:00'), 0),
(7, 13, 13, 3, 'Đồ sạch nhưng giao trễ hơn hẹn một chút', TIMESTAMP(DATE_ADD(@d0, INTERVAL -64 DAY), '11:52:00'), 0),
(8, 14, 19, 4, 'Đặt online tiện, theo dõi đơn rõ ràng', TIMESTAMP(DATE_ADD(@d0, INTERVAL -61 DAY), '03:20:00'), 0),
(9, 16, 15, 4, 'Đặt online tiện, theo dõi đơn rõ ràng', TIMESTAMP(DATE_ADD(@d0, INTERVAL -59 DAY), '22:18:00'), 0),
(10, 18, 22, 5, 'Giặt kỹ, áo trắng hết ố cổ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -60 DAY), '22:53:00'), 0),
(11, 19, 13, 5, 'Đồ sạch, thơm, gấp gọn gàng', TIMESTAMP(DATE_ADD(@d0, INTERVAL -58 DAY), '20:57:00'), 0),
(12, 22, 15, 4, 'Chăn giặt xong thơm và mềm', TIMESTAMP(DATE_ADD(@d0, INTERVAL -52 DAY), '22:33:00'), 0),
(13, 24, 14, 5, 'Giao nhanh hơn hẹn', TIMESTAMP(DATE_ADD(@d0, INTERVAL -52 DAY), '02:23:00'), 0),
(14, 29, 17, 5, 'Giá hợp lý, sẽ quay lại', TIMESTAMP(DATE_ADD(@d0, INTERVAL -46 DAY), '05:57:00'), 0),
(15, 30, 19, 5, 'Đặt online tiện, theo dõi đơn rõ ràng', TIMESTAMP(DATE_ADD(@d0, INTERVAL -44 DAY), '05:49:00'), 0),
(16, 31, 20, 5, 'Shipper đúng giờ, thân thiện', TIMESTAMP(DATE_ADD(@d0, INTERVAL -43 DAY), '02:30:00'), 0),
(17, 33, 17, 5, 'Giặt kỹ, áo trắng hết ố cổ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -38 DAY), '00:13:00'), 0),
(18, 36, 18, 4, 'Chăn giặt xong thơm và mềm', TIMESTAMP(DATE_ADD(@d0, INTERVAL -39 DAY), '17:22:00'), 0),
(19, 37, 24, 5, 'Chăn giặt xong thơm và mềm', TIMESTAMP(DATE_ADD(@d0, INTERVAL -38 DAY), '22:30:00'), 0),
(20, 38, 1, 4, 'Giao nhanh hơn hẹn', TIMESTAMP(DATE_ADD(@d0, INTERVAL -39 DAY), '07:39:00'), 0),
(21, 40, 18, 5, NULL, TIMESTAMP(DATE_ADD(@d0, INTERVAL -38 DAY), '20:23:00'), 0),
(22, 42, 1, 5, 'Chăn giặt xong thơm và mềm', TIMESTAMP(DATE_ADD(@d0, INTERVAL -36 DAY), '20:09:00'), 0),
(23, 48, 21, 4, 'Đồ sạch, thơm, gấp gọn gàng', TIMESTAMP(DATE_ADD(@d0, INTERVAL -32 DAY), '20:54:00'), 0),
(24, 50, 13, 5, NULL, TIMESTAMP(DATE_ADD(@d0, INTERVAL -26 DAY), '13:52:00'), 0),
(25, 51, 24, 5, 'Đặt online tiện, theo dõi đơn rõ ràng', TIMESTAMP(DATE_ADD(@d0, INTERVAL -26 DAY), '17:03:00'), 0),
(26, 53, 20, 4, 'Giá hợp lý, sẽ quay lại', TIMESTAMP(DATE_ADD(@d0, INTERVAL -23 DAY), '04:11:00'), 0),
(27, 55, 20, 4, 'Đồ sạch, thơm, gấp gọn gàng', TIMESTAMP(DATE_ADD(@d0, INTERVAL -20 DAY), '04:53:00'), 0),
(28, 59, 11, 4, 'Shipper đúng giờ, thân thiện', TIMESTAMP(DATE_ADD(@d0, INTERVAL -16 DAY), '11:53:00'), 0),
(29, 64, 14, 5, 'Giặt kỹ, áo trắng hết ố cổ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -9 DAY), '07:34:00'), 0),
(30, 66, 15, 5, 'Giao nhanh hơn hẹn', TIMESTAMP(DATE_ADD(@d0, INTERVAL -8 DAY), '18:07:00'), 0),
(31, 70, 14, 3, 'Đồ sạch nhưng giao trễ hơn hẹn một chút', TIMESTAMP(DATE_ADD(@d0, INTERVAL -2 DAY), '10:11:00'), 0),
(32, 72, 17, 5, NULL, TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '20:38:00'), 0),
(33, 74, 1, 4, NULL, TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '08:07:00'), 0),
(34, 68, 16, 1, 'Quảng cáo dịch vụ giá rẻ, liên hệ zalo 09xx', TIMESTAMP(DATE_ADD(@d0, INTERVAL -4 DAY), '22:42:00'), 1),
(35, 79, 13, 2, 'Vest ủi còn hằn nếp ở tay áo, phải ủi lại', TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '21:10:00'), 0),
(36, 49, 13, 3, 'Vest ủi chưa phẳng phần ve áo', TIMESTAMP(DATE_ADD(@d0, INTERVAL -29 DAY), '21:20:00'), 0),
(37, 5, 15, 3, 'Giày trắng còn vết bẩn ở mũi, chưa sạch hẳn', TIMESTAMP(DATE_ADD(@d0, INTERVAL -70 DAY), '20:40:00'), 0),
(38, 8, 11, 3, 'Giày sạch nhưng đế còn ố vàng', TIMESTAMP(DATE_ADD(@d0, INTERVAL -67 DAY), '21:05:00'), 0),
(39, 9, 15, 3, 'Gối giặt xong bị vón bông, không còn phồng', TIMESTAMP(DATE_ADD(@d0, INTERVAL -67 DAY), '21:30:00'), 0),
(40, 41, 2, 2, 'Mũ bảo hiểm còn mùi, lớp lót chưa khô hẳn', TIMESTAMP(DATE_ADD(@d0, INTERVAL -35 DAY), '21:00:00'), 0),
(41, 34, 13, 5, 'Giặt sạch, giao đúng giờ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -44 DAY), '20:30:00'), 0),
(42, 54, 19, 5, 'Áo trắng sạch, không bị ố', TIMESTAMP(DATE_ADD(@d0, INTERVAL -23 DAY), '20:10:00'), 0),
(43, 67, 15, 5, 'Đồ trắng sạch, thơm', TIMESTAMP(DATE_ADD(@d0, INTERVAL -8 DAY), '20:45:00'), 0),
(44, 26, 14, 5, 'Đồ lót giặt riêng, sạch sẽ', TIMESTAMP(DATE_ADD(@d0, INTERVAL -53 DAY), '21:15:00'), 0),
(45, 75, 6, 5, 'Sơ mi ủi phẳng, đồ trắng sạch', TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '20:20:00'), 0);

-- Trạng thái đủ loại: PENDING (chờ xử lý), PROCESSING, RESOLVED, CLOSED; có tin nhắn thêm của khách.
INSERT INTO support_request (id, title, content, response, customer_reply, status, created_at, resolved_at, customer_id, handled_by_id, order_id) VALUES
(1, 'Hỏi tiến độ đơn', 'Đơn DH-0083 của mình bao giờ xong vậy shop?', 'Đơn đang giặt, dự kiến giao tối mai đúng hẹn ạ.', NULL, 'RESOLVED', TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '11:00:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '11:30:00'), 2, 3, 83),
(2, 'Muốn hẹn giao lại', 'Hôm qua mình đi vắng nên shipper giao không được, mai giao lại giúp mình đơn DH-0076 nhé.', NULL, NULL, 'PENDING', TIMESTAMP(DATE_ADD(@d0, INTERVAL 0 DAY), '08:10:00'), NULL, 24, NULL, 76),
(3, 'Áo bị phai màu', 'Một áo màu trong đơn DH-0070 bị loang màu sau khi giặt, shop xem giúp mình.', NULL, NULL, 'PENDING', TIMESTAMP(DATE_ADD(@d0, INTERVAL -3 DAY), '23:13:00'), NULL, 14, NULL, 70),
(4, 'Hỏi khuyến mãi 10 kg', 'Đơn 10 kg gồm cả chăn có được giảm 10% không shop?', 'Có ạ, chỉ cần tổng số kg các dịch vụ tính theo kg từ 10 kg trở lên.', NULL, 'PROCESSING', TIMESTAMP(DATE_ADD(@d0, INTERVAL -1 DAY), '20:30:00'), NULL, 15, 7, NULL),
(5, 'Quên đồ trong túi áo', 'Mình để quên tai nghe trong túi áo khoác đơn DH-0031.', 'Tiệm đã tìm thấy và giữ lại, lần sau shipper mang trả cho bạn.', CONCAT('[', DATE_FORMAT(TIMESTAMP(DATE_ADD(@d0, INTERVAL -44 DAY), '11:40:00'), '%H:%i %d/%m'), '] ', 'Cảm ơn shop nhiều!'), 'CLOSED', TIMESTAMP(DATE_ADD(@d0, INTERVAL -44 DAY), '09:20:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -44 DAY), '10:50:00'), 20, 3, 31),
(6, 'Đổi giờ giao', 'Cho mình đổi giờ giao đơn DH-0013 sang buổi tối.', 'Tiệm đã đổi sang buổi Tối như bạn yêu cầu.', NULL, 'CLOSED', TIMESTAMP(DATE_ADD(@d0, INTERVAL -66 DAY), '13:20:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -66 DAY), '14:20:00'), 13, 7, 13),
(7, 'Hủy đơn đặt nhầm', 'Mình đặt nhầm đơn DH-0046, hủy giúp mình.', 'Tiệm đã hủy đơn cho bạn.', NULL, 'RESOLVED', TIMESTAMP(DATE_ADD(@d0, INTERVAL -37 DAY), '09:40:00'), TIMESTAMP(DATE_ADD(@d0, INTERVAL -37 DAY), '10:05:00'), 22, 3, 46),
(8, 'Giặt giày da được không?', 'Shop có nhận làm mới giày da lộn không ạ?', 'Có ạ, dịch vụ Làm mới giày da 70.000 đ/đôi, xử lý 3 ngày.', CONCAT('[', DATE_FORMAT(TIMESTAMP(DATE_ADD(@d0, INTERVAL -2 DAY), '21:05:00'), '%H:%i %d/%m'), '] ', 'Vậy mai mình mang qua 2 đôi nhé'), 'PENDING', TIMESTAMP(DATE_ADD(@d0, INTERVAL -2 DAY), '19:40:00'), NULL, 20, 7, NULL);

-- Đồng bộ AUTO_INCREMENT để dữ liệu tạo mới bằng API bắt đầu sau dữ liệu mẫu.
ALTER TABLE role AUTO_INCREMENT = 4;
ALTER TABLE `user` AUTO_INCREMENT = 28;
ALTER TABLE service_category AUTO_INCREMENT = 108;
ALTER TABLE service AUTO_INCREMENT = 151;
ALTER TABLE delivery_area AUTO_INCREMENT = 7;
ALTER TABLE delivery_session AUTO_INCREMENT = 4;
ALTER TABLE payment_method AUTO_INCREMENT = 4;
ALTER TABLE promotion AUTO_INCREMENT = 12;
ALTER TABLE address AUTO_INCREMENT = 21;
ALTER TABLE cart AUTO_INCREMENT = 19;
ALTER TABLE cart_detail AUTO_INCREMENT = 9;
ALTER TABLE orders AUTO_INCREMENT = 95;
ALTER TABLE order_detail AUTO_INCREMENT = 183;
ALTER TABLE order_image AUTO_INCREMENT = 74;
ALTER TABLE payment AUTO_INCREMENT = 73;
ALTER TABLE delivery_assignment AUTO_INCREMENT = 96;
ALTER TABLE delivery_image AUTO_INCREMENT = 80;
ALTER TABLE review AUTO_INCREMENT = 46;
ALTER TABLE support_request AUTO_INCREMENT = 9;

-- Kiểm tra nhanh số bản ghi sau khi nạp.
SELECT 'user' AS bang, COUNT(*) AS so_dong FROM `user`
UNION ALL SELECT 'customer', COUNT(*) FROM customer
UNION ALL SELECT 'employee', COUNT(*) FROM employee
UNION ALL SELECT 'service', COUNT(*) FROM service
UNION ALL SELECT 'address', COUNT(*) FROM address
UNION ALL SELECT 'orders', COUNT(*) FROM orders
UNION ALL SELECT 'order_detail', COUNT(*) FROM order_detail
UNION ALL SELECT 'payment', COUNT(*) FROM payment
UNION ALL SELECT 'delivery_assignment', COUNT(*) FROM delivery_assignment
UNION ALL SELECT 'review', COUNT(*) FROM review
UNION ALL SELECT 'support_request', COUNT(*) FROM support_request;

-- =========================================================
-- ẢNH DỊCH VỤ (Pexels, dùng miễn phí, không bắt buộc ghi nguồn)
-- Cột image_url đã có trong schema.sql; lệnh ALTER chỉ để file chạy được trên database cũ.
-- Dịch vụ cùng món dùng chung ảnh.
-- =========================================================
ALTER TABLE service ADD COLUMN IF NOT EXISTS image_url VARCHAR(500);

UPDATE service SET image_url = 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 101;  -- Giặt sấy đồ màu
UPDATE service SET image_url = 'https://images.pexels.com/photos/9594142/pexels-photo-9594142.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 102;  -- Giặt sấy đồ lót
UPDATE service SET image_url = 'https://images.pexels.com/photos/7691101/pexels-photo-7691101.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 103;  -- Giặt sấy đồ trắng
UPDATE service SET image_url = 'https://images.pexels.com/photos/11324518/pexels-photo-11324518.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 104;  -- Giặt giày thể thao
UPDATE service SET image_url = 'https://images.pexels.com/photos/8266907/pexels-photo-8266907.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 105;  -- Giặt balo
UPDATE service SET image_url = 'https://images.pexels.com/photos/37290957/pexels-photo-37290957/free-photo-of-cute-croc-sandals-with-animal-charms.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 106;  -- Giặt dép Crocs
UPDATE service SET image_url = 'https://images.pexels.com/photos/33039735/pexels-photo-33039735/free-photo-of-elegant-brown-leather-shoes-on-wooden-table.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 107;  -- Làm mới giày da
UPDATE service SET image_url = 'https://images.pexels.com/photos/37595197/pexels-photo-37595197/free-photo-of-black-leather-jacket-on-hangers-in-closet.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 108;  -- Làm mới áo da
UPDATE service SET image_url = 'https://images.pexels.com/photos/14642652/pexels-photo-14642652.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 109;  -- Giặt chăn
UPDATE service SET image_url = 'https://images.pexels.com/photos/6312053/pexels-photo-6312053.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 110;  -- Giặt gối
UPDATE service SET image_url = 'https://images.pexels.com/photos/12944779/pexels-photo-12944779.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 111;  -- Giặt rèm
UPDATE service SET image_url = 'https://images.pexels.com/photos/30002536/pexels-photo-30002536/free-photo-of-stack-of-vibrant-persian-rugs-with-intricate-patterns.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 112;  -- Giặt thảm
UPDATE service SET image_url = 'https://images.pexels.com/photos/4887162/pexels-photo-4887162.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 113;  -- Giặt gấu bông
UPDATE service SET image_url = 'https://images.pexels.com/photos/36139438/pexels-photo-36139438/free-photo-of-modern-black-motorcycle-helmet-on-table-indoors.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 114;  -- Giặt mũ bảo hiểm 1/2
UPDATE service SET image_url = 'https://images.pexels.com/photos/36139438/pexels-photo-36139438/free-photo-of-modern-black-motorcycle-helmet-on-table-indoors.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 115;  -- Giặt mũ bảo hiểm 3/4
UPDATE service SET image_url = 'https://images.pexels.com/photos/36139438/pexels-photo-36139438/free-photo-of-modern-black-motorcycle-helmet-on-table-indoors.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 116;  -- Giặt mũ bảo hiểm full face
UPDATE service SET image_url = 'https://images.pexels.com/photos/7691898/pexels-photo-7691898.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 117;  -- Tẩy đồ
UPDATE service SET image_url = 'https://images.pexels.com/photos/5902896/pexels-photo-5902896.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 118;  -- Lấy ngay trong ngày
UPDATE service SET image_url = 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 119;  -- Giặt ủi áo polo
UPDATE service SET image_url = 'https://images.pexels.com/photos/26956136/pexels-photo-26956136/free-photo-of-mesh-baseball-cap.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 120;  -- Giặt ủi mũ
UPDATE service SET image_url = 'https://images.pexels.com/photos/30710089/pexels-photo-30710089/free-photo-of-colorful-assorted-men-s-shorts-in-various-styles.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 121;  -- Giặt ủi quần ngắn
UPDATE service SET image_url = 'https://images.pexels.com/photos/6833654/pexels-photo-6833654.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 122;  -- Giặt ủi váy
UPDATE service SET image_url = 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 123;  -- Giặt ủi đồ bộ
UPDATE service SET image_url = 'https://images.pexels.com/photos/19814912/pexels-photo-19814912/free-photo-of-folded-crochet-scarf.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 124;  -- Giặt ủi khăn choàng
UPDATE service SET image_url = 'https://images.pexels.com/photos/12555806/pexels-photo-12555806.png?auto=compress&cs=tinysrgb&w=600' WHERE id = 125;  -- Giặt ủi quần/áo nỉ
UPDATE service SET image_url = 'https://images.pexels.com/photos/29435486/pexels-photo-29435486/free-photo-of-elegant-woman-in-traditional-ao-dai-attire.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 126;  -- Giặt ủi áo dài
UPDATE service SET image_url = 'https://images.pexels.com/photos/31842963/pexels-photo-31842963/free-photo-of-colorful-assortment-of-pants-on-hangers.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 127;  -- Giặt ủi quần âu
UPDATE service SET image_url = 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 128;  -- Giặt ủi vest
UPDATE service SET image_url = 'https://images.pexels.com/photos/30569741/pexels-photo-30569741/free-photo-of-stack-of-folded-sweaters-on-white-background.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 129;  -- Giặt ủi áo len
UPDATE service SET image_url = 'https://images.pexels.com/photos/31842963/pexels-photo-31842963/free-photo-of-colorful-assortment-of-pants-on-hangers.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 130;  -- Giặt ủi quần dài
UPDATE service SET image_url = 'https://images.pexels.com/photos/16625625/pexels-photo-16625625/free-photo-of-wedding-dress-hanging-over-curtain.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 131;  -- Giặt ủi váy cưới
UPDATE service SET image_url = 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 132;  -- Giặt ủi áo sơ mi
UPDATE service SET image_url = 'https://images.pexels.com/photos/4271569/pexels-photo-4271569.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 133;  -- Giặt ủi chân váy
UPDATE service SET image_url = 'https://images.pexels.com/photos/8463179/pexels-photo-8463179.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 134;  -- Giặt ủi áo khoác
UPDATE service SET image_url = 'https://images.pexels.com/photos/28576619/pexels-photo-28576619/free-photo-of-freshly-ironed-clothes-on-board-with-steam-iron.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 135;  -- Ủi đồ bộ
UPDATE service SET image_url = 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 136;  -- Ủi áo sơ mi
UPDATE service SET image_url = 'https://images.pexels.com/photos/31842963/pexels-photo-31842963/free-photo-of-colorful-assortment-of-pants-on-hangers.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 137;  -- Ủi quần âu
UPDATE service SET image_url = 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 138;  -- Ủi vest
UPDATE service SET image_url = 'https://images.pexels.com/photos/8463179/pexels-photo-8463179.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 139;  -- Ủi áo khoác
UPDATE service SET image_url = 'https://images.pexels.com/photos/26956136/pexels-photo-26956136/free-photo-of-mesh-baseball-cap.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 140;  -- Ủi mũ
UPDATE service SET image_url = 'https://images.pexels.com/photos/19814912/pexels-photo-19814912/free-photo-of-folded-crochet-scarf.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 141;  -- Ủi khăn choàng
UPDATE service SET image_url = 'https://images.pexels.com/photos/6833654/pexels-photo-6833654.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 142;  -- Ủi váy
UPDATE service SET image_url = 'https://images.pexels.com/photos/4271569/pexels-photo-4271569.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 143;  -- Ủi chân váy
UPDATE service SET image_url = 'https://images.pexels.com/photos/29435486/pexels-photo-29435486/free-photo-of-elegant-woman-in-traditional-ao-dai-attire.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 144;  -- Ủi áo dài
UPDATE service SET image_url = 'https://images.pexels.com/photos/12555806/pexels-photo-12555806.png?auto=compress&cs=tinysrgb&w=600' WHERE id = 145;  -- Ủi quần/áo nỉ
UPDATE service SET image_url = 'https://images.pexels.com/photos/30710089/pexels-photo-30710089/free-photo-of-colorful-assorted-men-s-shorts-in-various-styles.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 146;  -- Ủi quần ngắn
UPDATE service SET image_url = 'https://images.pexels.com/photos/31842963/pexels-photo-31842963/free-photo-of-colorful-assortment-of-pants-on-hangers.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 147;  -- Ủi quần dài
UPDATE service SET image_url = 'https://images.pexels.com/photos/20763273/pexels-photo-20763273/free-photo-of-folded-polo-shirt.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 148;  -- Ủi áo polo
UPDATE service SET image_url = 'https://images.pexels.com/photos/16625625/pexels-photo-16625625/free-photo-of-wedding-dress-hanging-over-curtain.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 149;  -- Ủi váy cưới
UPDATE service SET image_url = 'https://images.pexels.com/photos/30569741/pexels-photo-30569741/free-photo-of-stack-of-folded-sweaters-on-white-background.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 150;  -- Ủi áo len
-- 5 dịch vụ gốc (id 1-6) dùng chung ảnh với dịch vụ cùng món ở trên
UPDATE service SET image_url = 'https://images.pexels.com/photos/33237847/pexels-photo-33237847/free-photo-of-colorful-laundry-basket-with-mixed-clothes.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 1;  -- Giặt sấy thường (ảnh giỏ đồ như #101)
UPDATE service SET image_url = 'https://images.pexels.com/photos/14642652/pexels-photo-14642652.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 2;  -- Giặt chăn mền (như #109)
UPDATE service SET image_url = 'https://images.pexels.com/photos/20428090/pexels-photo-20428090/free-photo-of-suit-hanging-on-door.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 3;  -- Giặt hấp áo vest (như #128)
UPDATE service SET image_url = 'https://images.pexels.com/photos/12944779/pexels-photo-12944779.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 5;  -- Giặt rèm cửa (như #111)
UPDATE service SET image_url = 'https://images.pexels.com/photos/28576622/pexels-photo-28576622/free-photo-of-minimalist-white-shirt-hanging-on-hanger.jpeg?auto=compress&cs=tinysrgb&w=600' WHERE id = 6;  -- Ủi quần áo (ảnh áo sơ mi như #132)
