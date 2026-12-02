-- Dữ liệu mẫu đầy đủ cho hệ thống Tiệm giặt sấy KKKT
-- CẢNH BÁO: file này xóa dữ liệu hiện có trong các bảng nghiệp vụ rồi nạp lại dữ liệu mẫu.
-- Chạy sau khi Back-End đã khởi động ít nhất một lần để Hibernate tạo đủ bảng.

CREATE DATABASE IF NOT EXISTS tiemgiatsaykkkt
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;
USE tiemgiatsaykkkt;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- Xóa từ bảng con đến bảng cha để có thể chạy lại file nhiều lần.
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

-- Mật khẩu mọi tài khoản mẫu là 123456, lưu dạng mã BCrypt (app không lưu mật khẩu chữ thường).
-- Lỡ nạp mật khẩu chữ thường thì lần bật app kế tiếp PasswordMigration sẽ tự băm lại.
INSERT INTO `user` (id, email, password, phone_number, name, date_of_birth, active) VALUES
(1, 'an@gmail.com',       '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0901000001', 'Nguyễn Văn An',    '2002-05-10', 1),
(2, 'binh@gmail.com',     '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0901000002', 'Trần Thị Bình',    '2001-08-20', 1),
(3, 'quay@kkkt.vn',       '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0902000001', 'Lê Nhân Viên',     '2000-01-15', 1),
(4, 'ship@kkkt.vn',       '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0902000002', 'Phạm Giao Hàng',   '1999-11-30', 1),
(5, 'admin@kkkt.vn',      '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0902000003', 'Nguyễn Quản Trị',  '1995-06-12', 1),
(6, 'chi@gmail.com',      '$2a$10$z.4n5IrNmIIpSpJM4/PBdefjBDV51azb2x/VP7FV/e1icCsvTF6ze', '0901000003', 'Lê Minh Chi',       '2003-03-25', 1);

INSERT INTO customer (id) VALUES
(1), (2), (6);

INSERT INTO employee (id, join_date, address, work_status, shift, role_id) VALUES
(3, '2026-01-01', 'Gò Vấp, TP.HCM',     'ACTIVE', 'MORNING',   2),
(4, '2026-02-01', 'Bình Thạnh, TP.HCM', 'ACTIVE', 'FULL_TIME', 3),
(5, '2025-01-01', 'Quận 1, TP.HCM',      'ACTIVE', 'FULL_TIME', 1);

-- =========================================================
-- 2. DANH MỤC DỊCH VỤ, GIAO NHẬN VÀ THANH TOÁN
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
(3, 'Quận 1',           50000, 0);

INSERT INTO delivery_session (id, name, start_time, end_time, is_active) VALUES
(1, 'Sáng',  '08:00:00', '11:00:00', 1),
(2, 'Chiều', '14:00:00', '17:00:00', 1),
(3, 'Tối',   '18:00:00', '20:00:00', 1);

INSERT INTO payment_method (id, name, description, is_active) VALUES
(1, 'Tiền mặt', 'Trả tiền mặt tại quầy hoặc cho shipper', 1),
(2, 'PayOS',    'Quét mã VietQR qua cổng PayOS',         1),
(3, 'VNPay',    'Cổng thanh toán trực tuyến VNPay',      0);

INSERT INTO promotion (id, name, start_date, end_date, kg, discount, active) VALUES
(1, 'Giặt từ 10 kg giảm 10%', '2026-10-01', '2026-12-31', 10, 10, 1),
(2, 'Khuyến mãi đầu năm',     '2026-01-01', '2026-02-28',  5,  5, 0);

-- =========================================================
-- 3. ĐỊA CHỈ VÀ GIỎ DỊCH VỤ
-- =========================================================

INSERT INTO address (id, address, is_default, customer_id, delivery_area_id) VALUES
(1, '12 Nguyễn Văn Lượng, Gò Vấp', 1, 1, 1),
(2, '45 Phan Văn Trị, Gò Vấp',     1, 2, 2),
(3, '88 Lê Đức Thọ, Gò Vấp',       1, 6, 1),
(4, '120 Quang Trung, Gò Vấp',     0, 1, 2);

INSERT INTO cart (id, customer_id) VALUES
(1, 1),
(2, 2),
(3, 6);

INSERT INTO cart_detail (id, quantity, cart_id, service_id) VALUES
(1, 2.5, 1, 1),
(2, 1.0, 1, 2),
(3, 2.0, 2, 3),
(4, 3.0, 3, 6);

-- =========================================================
-- 4. ĐƠN HÀNG VÀ CHI TIẾT ĐƠN
-- =========================================================

-- Các NULL bên dưới là có chủ đích:
--   * returned_date chưa có khi đơn chưa hoàn thành.
--   * customer_id không có đối với khách vãng lai.
--   * discount_amount = 0 cho các đơn không đủ điều kiện khuyến mãi (< 10 kg).
--   * is_pickup / is_delivery: shipper tới lấy / shipper giao về; phí ship = phí phường × số chiều tận nhà (R4).
--   * Chỉ đơn đã hoàn thành mới có thanh toán: khách trả tiền một lần khi nhận lại đồ (R9).
--
-- Tính toán lại chuẩn:
--   Đơn 1: shipper lấy, khách tới quầy nhận. 3kg×15k=45k + chăn 1×50k=50k → subtotal=95k, ship=15k (1 chiều), 3kg<10kg → discount=0  → total=110k
--   Đơn 2: khách tự mang tới, tự tới lấy. vest 1×80k → subtotal=80k, ship=0, 0kg<10kg → discount=0  → total=80k
--   Đơn 3: shipper lấy (Phường 3), khách tới quầy nhận. 5kg×15k=75k → subtotal=75k, ship=20k (1 chiều), 5kg<10kg → discount=0  → total=95k
--   Đơn 4: khách mang tới, shipper giao về, đã thu chuyển khoản. 2vest×80k=160k, ship=15k, promotion_id=2 (inactive) → discount=0  → total=175k
--   Đơn 5: khách mang tới, giặt xong đã phân shipper giao về, chưa thu. 3kg×15k=45k + ủi 1×10k=10k → subtotal=55k, ship=15k (1 chiều), 3kg<10kg → discount=0  → total=70k
INSERT INTO orders (
    id, status, total_price, discount_amount, shipping_fee, note, is_pickup, is_delivery,
    received_date, returned_date,
    customer_name, customer_phone,
    receiver_name, receiver_phone, receiver_street,
    delivery_area_id, customer_id, receiving_staff_id, promotion_id
) VALUES
(1, 'PENDING_PAYMENT', 110000, 0, 15000,
    'Shipper đã lấy đồ về tiệm, đang kiểm đồ', 1, 0,
    '2026-10-22 09:00:00', NULL,
    'Khách lẻ', '0909123456',
    'Khách lẻ', '0909123456', '12 Nguyễn Văn Lượng',
    1, NULL, 3, 1),
(2, 'PENDING', 80000, 0, 0,
    'Khách đặt online, tự mang đồ tới tiệm', 0, 0,
    NULL, NULL,
    'Nguyễn Văn An', '0901000001',
    'Nguyễn Văn An', '0901000001', '12 Nguyễn Văn Lượng',
    1, 1, 3, 1),
(3, 'PROCESSING', 95000, 0, 20000,
    '[21/10 08:30] Đã nhận đồ và xác nhận dịch vụ với khách', 1, 0,
    '2026-10-21 08:30:00', NULL,
    'Trần Thị Bình', '0901000002',
    'Trần Thị Bình', '0901000002', '45 Phan Văn Trị',
    2, 2, 3, 1),
(4, 'COMPLETED', 175000, 0, 15000,
    'Đơn đã hoàn thành và khách đã nhận đồ', 0, 1,
    '2026-10-18 10:00:00', '2026-10-20 17:00:00',
    'Nguyễn Văn An', '0901000001',
    'Nguyễn Văn An', '0901000001', '12 Nguyễn Văn Lượng',
    1, 1, 3, 2),
(5, 'READY_FOR_PICKUP', 70000, 0, 15000,
    'Đã giặt xong, chờ shipper giao trả', 0, 1,
    '2026-10-23 08:00:00', NULL,
    'Lê Minh Chi', '0901000003',
    'Lê Minh Chi', '0901000003', '88 Lê Đức Thọ',
    1, 6, 3, 1);

INSERT INTO order_detail (id, order_id, service_id, quantity, unit_price, item_condition) VALUES
(1, 1, 1, 3.0, 15000, 'Áo trắng có vết ố ở tay áo'),
(2, 1, 2, 1.0, 50000, 'Chăn màu xanh, không rách'),
(3, 2, 3, 1.0, 80000, 'Vest đen còn đủ nút'),
(4, 3, 1, 5.0, 15000, 'Quần áo màu, không có đồ dễ phai'),
(5, 4, 3, 2.0, 80000, 'Hai bộ vest, một áo bị sứt nút'),
(6, 5, 1, 3.0, 15000, 'Quần áo thường'),
(7, 5, 6, 1.0, 10000, 'Một áo sơ mi cần ủi');

INSERT INTO order_image (id, order_id, img_url, note, created_at) VALUES
(1, 1, 'https://example.com/orders/1/ao-trang.jpg', 'Áo trắng có vết ố ở tay', '2026-10-22 09:05:00'),
(2, 3, 'https://example.com/orders/3/ao-khoac.jpg', 'Áo khoác bị sờn tay',     '2026-10-21 08:35:00'),
(3, 4, 'https://example.com/orders/4/vest-den.jpg', 'Vest đen bị sứt một nút', '2026-10-18 10:05:00');

-- =========================================================
-- 5. THANH TOÁN
-- =========================================================

INSERT INTO payment (
    id, order_id, payment_method_id, amount,
    transaction_id, payment_date, status
) VALUES
(2, 4, 2, 175000, 'FT000-ORDER-4',  '2026-10-20 17:00:00', 'SUCCESS');

-- =========================================================
-- 6. PHÂN CÔNG GIAO NHẬN VÀ ẢNH GIAO NHẬN
-- =========================================================

INSERT INTO delivery_assignment (
    id, expected_delivery_date, delivered_at, delivery_status,
    assignment_type, order_id, delivery_staff_id,
    delivery_session_id, delivery_area_id
) VALUES
(1, '2026-10-22', '2026-10-22 08:45:00', 'DELIVERED',
    'PICKUP', 1, 4, 1, 1),
(2, '2026-10-21', '2026-10-21 08:20:00', 'DELIVERED',
    'PICKUP', 3, 4, 1, 2),
(3, '2026-10-20', '2026-10-20 17:00:00', 'DELIVERED',
    'RETURN', 4, 4, 2, 1),
(4, '2026-10-25', NULL, 'ASSIGNED',
    'RETURN', 5, 4, 2, 1);

INSERT INTO delivery_image (id, img_url, delivery_assignment_id) VALUES
(1, 'https://example.com/delivery/1/pickup.jpg', 1),
(2, 'https://example.com/delivery/2/pickup.jpg', 2),
(3, 'https://example.com/delivery/3/returned.jpg', 3);

-- =========================================================
-- 7. ĐÁNH GIÁ VÀ HỖ TRỢ KHÁCH HÀNG
-- =========================================================

INSERT INTO review (id, order_id, customer_id, rating, comment, created_at) VALUES
(1, 4, 1, 5, 'Đồ sạch, thơm và giao đúng giờ', '2026-10-20 18:00:00');

INSERT INTO support_request (
    id, title, content, response, status,
    created_at, resolved_at, customer_id, handled_by_id, order_id
) VALUES
(1, 'Hỏi tiến độ đơn hàng',
    'Tôi muốn biết khi nào đơn số 3 hoàn thành.',
    'Đơn đang được xử lý và dự kiến hoàn thành trong ngày mai.',
    'RESOLVED', '2026-10-21 10:00:00', '2026-10-21 10:30:00', 2, 3, 3),
(2, 'Yêu cầu giao lại đồ',
    'Tôi cần đổi thời gian giao đơn số 4 sang buổi chiều.',
    'Cửa hàng đã chuyển lịch giao sang khung giờ chiều.',
    'CLOSED', '2026-10-19 09:00:00', '2026-10-19 09:20:00', 1, 3, 4);

-- Đồng bộ AUTO_INCREMENT để dữ liệu tạo mới bằng API bắt đầu sau dữ liệu mẫu.
ALTER TABLE role AUTO_INCREMENT = 4;
ALTER TABLE `user` AUTO_INCREMENT = 7;
ALTER TABLE service_category AUTO_INCREMENT = 4;
ALTER TABLE service AUTO_INCREMENT = 7;
ALTER TABLE delivery_area AUTO_INCREMENT = 4;
ALTER TABLE delivery_session AUTO_INCREMENT = 4;
ALTER TABLE payment_method AUTO_INCREMENT = 4;
ALTER TABLE promotion AUTO_INCREMENT = 3;
ALTER TABLE address AUTO_INCREMENT = 5;
ALTER TABLE cart AUTO_INCREMENT = 4;
ALTER TABLE cart_detail AUTO_INCREMENT = 5;
ALTER TABLE orders AUTO_INCREMENT = 6;
ALTER TABLE order_detail AUTO_INCREMENT = 8;
ALTER TABLE order_image AUTO_INCREMENT = 4;
ALTER TABLE payment AUTO_INCREMENT = 4;
ALTER TABLE delivery_assignment AUTO_INCREMENT = 5;
ALTER TABLE delivery_image AUTO_INCREMENT = 5;
ALTER TABLE review AUTO_INCREMENT = 2;
ALTER TABLE support_request AUTO_INCREMENT = 3;

-- Kiểm tra nhanh số lượng bản ghi sau khi nạp.
SELECT 'user' AS table_name, COUNT(*) AS total FROM `user`
UNION ALL SELECT 'customer', COUNT(*) FROM customer
UNION ALL SELECT 'employee', COUNT(*) FROM employee
UNION ALL SELECT 'service', COUNT(*) FROM service
UNION ALL SELECT 'orders', COUNT(*) FROM orders
UNION ALL SELECT 'payment', COUNT(*) FROM payment
UNION ALL SELECT 'delivery_assignment', COUNT(*) FROM delivery_assignment
UNION ALL SELECT 'support_request', COUNT(*) FROM support_request;

-- =========================================================
-- ẢNH DỊCH VỤ (Pexels, dùng miễn phí, không bắt buộc ghi nguồn)
-- Entity Service chưa có thuộc tính imageUrl nên thêm cột bằng ALTER TABLE.
-- Khi nhóm thêm "private String imageUrl;" vào Service thì Hibernate dùng luôn cột này.
-- Dịch vụ cùng món dùng chung ảnh. Link trang gốc từng ảnh: Claude outputs/anh_dichvu_pexels.json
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
