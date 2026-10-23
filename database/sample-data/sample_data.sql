-- Dữ liệu mẫu để test API đơn hàng / thanh toán
-- Chạy SAU KHI đã chạy Back-End 1 lần (Hibernate tạo bảng xong)
USE tiemgiatsaykkkt;

-- Vai trò
INSERT INTO role (id, name, description) VALUES
(1, 'ADMIN', 'Quản lý'),
(2, 'STAFF', 'Nhân viên tại quầy'),
(3, 'SHIPPER', 'Nhân viên giao hàng');

-- Người dùng (bảng cha) + Khách hàng / Nhân viên (bảng con, kế thừa JOINED)
INSERT INTO `user` (id, email, password, phone_number, name, date_of_birth, active) VALUES
(1, 'an@gmail.com',    '123456', '0901000001', 'Nguyễn Văn An',  '2002-05-10', 1),
(2, 'binh@gmail.com',  '123456', '0901000002', 'Trần Thị Bình',  '2001-08-20', 1),
(3, 'quay@kkkt.vn',    '123456', '0902000001', 'Lê Nhân Viên',   '2000-01-15', 1),
(4, 'ship@kkkt.vn',    '123456', '0902000002', 'Phạm Giao Hàng', '1999-11-30', 1);
INSERT INTO customer (id) VALUES (1), (2);
INSERT INTO employee (id, join_date, address, work_status, shift, role_id) VALUES
(3, '2026-01-01', 'Gò Vấp', 'ACTIVE', 'MORNING', 2),
(4, '2026-02-01', 'Gò Vấp', 'ACTIVE', 'FULL_TIME', 3);

-- Loại dịch vụ + dịch vụ
INSERT INTO service_category (id, name) VALUES (1, 'Giặt sấy'), (2, 'Giặt hấp');
INSERT INTO service (id, name, description, price, unit, is_active, category_id) VALUES
(1, 'Giặt sấy thường', 'Giặt + sấy khô, gấp gọn', 15000, 'KG',   1, 1),
(2, 'Giặt chăn mền',   'Chăn, mền, drap',          50000, 'ITEM', 1, 1),
(3, 'Giặt hấp áo vest','Giặt khô + ủi',            80000, 'ITEM', 1, 2),
(4, 'Giặt giày',       'Tạm ngưng để test lỗi',    40000, 'ITEM', 0, 1);

-- Khu vực giao nhận + khung giờ
INSERT INTO delivery_area (id, name, fee_per_turn, is_active) VALUES
(1, 'Phường 1, Gò Vấp', 15000, 1),
(2, 'Phường 3, Gò Vấp', 20000, 1),
(3, 'Quận 1',           50000, 0);
INSERT INTO delivery_session (id, name, start_time, end_time, is_active) VALUES
(1, 'Sáng', '08:00:00', '11:00:00', 1),
(2, 'Chiều', '14:00:00', '17:00:00', 1);

-- Phương thức thanh toán
INSERT INTO payment_method (id, name, description, is_active) VALUES
(1, 'Tiền mặt',     'Trả tại quầy', 1),
(2, 'Chuyển khoản', 'Chuyển khoản ngân hàng', 1);

-- ===================== ĐƠN HÀNG MẪU =====================
-- Đơn 1: khách vãng lai, tạo tại quầy, chờ thanh toán (dùng cho test tiếp nhận đồ)
-- Đơn 2: khách 1 đặt online, chờ cửa hàng nhận đồ
-- Đơn 3: khách 2, đã thanh toán, đang giặt
-- Đơn 4: khách 1, đã hoàn thành
-- Đơn tạo mới bằng API sẽ bắt đầu từ id 5
INSERT INTO orders (id, status, total_price, shipping_fee, note, is_pickup, received_date, returned_date,
                    customer_name, customer_phone, receiver_name, receiver_phone, receiver_street,
                    delivery_area_id, customer_id, receiving_staff_id) VALUES
(1, 'PENDING_PAYMENT', 110000, 15000, NULL, 0, '2026-10-22 09:00:00', NULL,
    'Khách lẻ', '0909123456', 'Khách lẻ', '0909123456', '12 Nguyễn Văn Lượng', 1, NULL, 3),
(2, 'PENDING',          80000,     0, NULL, 0, NULL, NULL,
    'Nguyễn Văn An', '0901000001', NULL, NULL, NULL, NULL, 1, NULL),
(3, 'PROCESSING',       95000, 20000, '[21/10 08:30] Thêm dịch vụ Giặt sấy thường (đã xác nhận với khách)', 0, '2026-10-21 08:30:00', NULL,
    'Trần Thị Bình', '0901000002', 'Trần Thị Bình', '0901000002', '45 Phan Văn Trị', 2, 2, 3),
(4, 'COMPLETED',       160000,     0, NULL, 0, '2026-10-18 10:00:00', '2026-10-20 17:00:00',
    'Nguyễn Văn An', '0901000001', NULL, NULL, NULL, NULL, 1, 3);

INSERT INTO order_detail (id, order_id, service_id, quantity, unit_price, item_condition) VALUES
(1, 1, 1, 3, 15000, 'Áo trắng có vết ố'),
(2, 1, 2, 1, 50000, NULL),
(3, 2, 3, 1, 80000, NULL),
(4, 3, 1, 5, 15000, NULL),
(5, 4, 3, 2, 80000, 'Vest đen, 1 cái sứt nút');

INSERT INTO payment (id, order_id, payment_method_id, amount, transaction_id, payment_date, status) VALUES
(1, 3, 1,  95000, NULL,    '2026-10-21 08:40:00', 'SUCCESS'),
(2, 4, 2, 160000, 'FT000', '2026-10-18 10:10:00', 'SUCCESS');

INSERT INTO order_image (id, order_id, img_url, note, created_at) VALUES
(1, 3, 'https://example.com/don3-ao.jpg', 'Áo khoác bị sờn tay', '2026-10-21 08:35:00');
