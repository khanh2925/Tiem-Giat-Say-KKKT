# Sơ đồ hoạt động phần của Kha: UC002, UC005, UC015, UC016, UC017
# Dùng: python3 ve_kha.py  -> tạo các file act_*.drawio cạnh file này
from activity_kit import *

LEFT_DOWN = {'style': 'exitX=0;exitY=0.5;entryX=0.5;entryY=0;'}   # ra cạnh trái, xuống đỉnh ô bên trái
RIGHT_IN = {'style': 'exitX=1;exitY=0.5;entryX=0;entryY=0.5;'}     # ra cạnh phải, vào cạnh trái (cùng hàng)
FAIL = {'loop': 1060}                                              # nhánh "Không gặp" chạy mép phải xuống phần dưới

# ---------- UC002 Lấy hàng ----------
build('act_lay_hang', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Nhân viên giao nhận chọn "Việc giao nhận"'),
    ('s1', 'S', 0, 2, 'Hiển thị tab "Lấy hàng": khách, địa chỉ, đồ trong đơn, ghi chú'),
    ('u2', 'U', 0, 3, 'Gọi khách nếu cần, bấm "Bắt đầu đi"'),
    ('s2', 'S', 0, 4, 'Kiểm tra lượt của mình, đơn chưa hủy, còn chờ lấy'),
    ('d1', 'S', 0, 5, 'D'),
    ('s3', 'S', 1, 5, 'Báo lỗi, vd "Đơn ... đã bị hủy, không cần lấy/giao nữa"'),
    ('s4', 'S', 0, 6, 'Chuyển lượt sang "Đang đi", ghi nhật ký đơn'),
    ('u3', 'U', 0, 7, 'Tới nhà khách'),
    ('d2', 'U', 0, 8, 'D'),
    ('u4', 'U', 0, 9, 'Bấm "Lấy thành công", nhập số túi, "Xác nhận"'),
    ('u5', 'U', 1, 9, 'Bấm "Không gặp", chọn lý do, "Xác nhận"'),
    ('s5', 'S', 0, 10, 'Ghi giờ nhận đồ, đơn sang "Đã nhận – chờ kiểm"'),
    ('s6', 'S', 0, 11, 'Chuyển lượt sang "Xong", ghi nhật ký số túi'),
    ('s7', 'S', 0, 12, 'Báo "Xác nhận lấy đồ thành công", lượt sang "Lịch sử"'),
    ('end1', 'S', 0, 13, 'END'),
    ('s8', 'S', 1, 14, 'Chuyển lượt sang "Thất bại", đếm lần lấy hụt'),
    ('d3', 'S', 1, 15, 'D'),
    ('s9', 'S', 1, 16, 'Đơn vẫn chờ lấy, về danh sách chưa phân công'),
    ('s10', 'S', 0, 16, 'Tiệm hủy đơn: đồ vẫn ở nhà khách (R16)'),
    ('s11', 'S', 0, 17, 'Ghi nhật ký đơn, báo đã ghi nhận'),
    ('end2', 'S', 0, 18, 'END'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 'u2'), ('u2', 's2'), ('s2', 'd1'),
    ('d1', 's4', 'Hợp lệ', D), ('d1', 's3', 'Không hợp lệ', R), ('s3', 's1', '', {'loop': 1080}),
    ('s4', 'u3'), ('u3', 'd2'), ('d2', 'u4', 'Gặp khách', D), ('d2', 'u5', 'Không gặp', R),
    ('u4', 's5', '', BL), ('s5', 's6'), ('s6', 's7'), ('s7', 'end1'),
    ('u5', 's8', '', FAIL), ('s8', 'd3'), ('d3', 's9', 'Hụt lần 1', D), ('d3', 's10', 'Hụt lần 2', LEFT_DOWN),
    ('s10', 's11'), ('s9', 's11', '', BR), ('s11', 'end2')])

# ---------- UC005 Giao hàng ----------
build('act_giao_hang', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Chọn "Việc giao nhận", tab "Giao hàng"'),
    ('s1', 'S', 0, 2, 'Hiển thị lượt giao: khách, địa chỉ, đồ, tiền đơn'),
    ('u2', 'U', 0, 3, 'Lấy đủ đồ, gọi khách nếu cần, bấm "Bắt đầu đi"'),
    ('s2', 'S', 0, 4, 'Kiểm tra lượt của mình, đơn đã giặt xong, còn ở tiệm'),
    ('d1', 'S', 0, 5, 'D'),
    ('s3', 'S', 1, 5, 'Báo lỗi, vd "Đơn ... chưa giặt xong hoặc không còn ở tiệm"'),
    ('s4', 'S', 0, 6, 'Lượt "Đang đi", đơn sang "Đang giao hàng"'),
    ('u3', 'U', 0, 7, 'Tới nhà khách, đưa đồ'),
    ('d2', 'U', 0, 8, 'D'),
    ('u4', 'U', 0, 9, 'Bấm "Giao thành công", đánh dấu đã chuyển khoản (nếu có)'),
    ('u5', 'U', 1, 9, 'Bấm "Không gặp", chọn lý do, "Xác nhận"'),
    ('s5', 'S', 0, 10, 'Kiểm tra thanh toán của đơn'),
    ('d4', 'S', 0, 11, 'D'),
    ('s6', 'S', 0, 12, 'Lưu thanh toán (nếu vừa chuyển khoản), đơn "Hoàn tất"'),
    ('s7', 'S', 1, 12, 'Đơn sang "Đã giao" (chưa thu tiền)'),
    ('s8', 'S', 0, 13, 'Lượt "Xong", ghi nhật ký, báo "Xác nhận giao hàng thành công"'),
    ('end1', 'S', 0, 14, 'END'),
    ('s9', 'S', 1, 15, 'Chuyển lượt sang "Thất bại", đếm lần giao hụt'),
    ('d3', 'S', 1, 16, 'D'),
    ('s10', 'S', 1, 17, 'Đơn "Giao thất bại", chờ hẹn giao lại'),
    ('s11', 'S', 0, 17, 'Thôi giao tận nhà, đơn "Đã xong – chờ nhận", khách tới quầy (R11)'),
    ('s12', 'S', 0, 18, 'Ghi nhật ký đơn, báo đã ghi nhận'),
    ('end2', 'S', 0, 19, 'END'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 'u2'), ('u2', 's2'), ('s2', 'd1'),
    ('d1', 's4', 'Hợp lệ', D), ('d1', 's3', 'Không hợp lệ', R), ('s3', 's1', '', {'loop': 1080}),
    ('s4', 'u3'), ('u3', 'd2'), ('d2', 'u4', 'Gặp khách', D), ('d2', 'u5', 'Không gặp', R),
    ('u4', 's5', '', BL), ('s5', 'd4'), ('d4', 's6', 'Đã thu tiền', D), ('d4', 's7', 'Chưa thu', R),
    ('s6', 's8'), ('s7', 's8', '', BR), ('s8', 'end1'),
    ('u5', 's9', '', FAIL), ('s9', 'd3'), ('d3', 's10', 'Hụt lần 1', D), ('d3', 's11', 'Hụt lần 2', LEFT_DOWN),
    ('s11', 's12'), ('s10', 's12', '', BR), ('s12', 'end2')])

# ---------- UC015 Quản lý giao nhận ----------
build('act_quan_ly_giao_nhan', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Quản lý chọn "Giao nhận"'),
    ('s1', 'S', 0, 2, 'Hiển thị tab "Khu vực & phí" và "Buổi giao"'),
    ('u2', 'U', 0, 3, 'Chọn tab "Khu vực & phí" hoặc "Buổi giao"'),
    ('d0', 'U', 0, 4, 'D'),
    ('u3', 'U', 0, 5, 'Bấm "Thêm khu vực" hoặc "Sửa"'),
    ('u7', 'U', 1, 5, 'Bấm "Tạm ngưng" / "Dùng lại", xác nhận'),
    ('s7', 'S', 1, 5, 'Đảo trạng thái, tải lại danh sách'),
    ('end2', 'S', 1, 6, 'END'),
    ('s2', 'S', 0, 6, 'Hiển thị hộp thêm / sửa khu vực hoặc sửa buổi'),
    ('u4', 'U', 0, 7, 'Nhập tên, phí mỗi lượt hoặc giờ bắt đầu, kết thúc; bấm "Lưu"'),
    ('s3', 'S', 0, 8, 'Kiểm tra tên, phí hoặc giờ bắt đầu, kết thúc'),
    ('d1', 'S', 0, 9, 'D'),
    ('s4', 'S', 1, 9, 'Báo lỗi, vd "Tên khu vực ... đã tồn tại"'),
    ('s5', 'S', 0, 10, 'Lưu khu vực / buổi giao vào cơ sở dữ liệu'),
    ('s6', 'S', 0, 11, 'Báo "Đã thêm khu vực" / "Đã lưu ...", tải lại danh sách'),
    ('end1', 'S', 0, 12, 'END'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 'u2'), ('u2', 'd0'),
    ('d0', 'u3', 'Thêm / sửa', D), ('d0', 'u7', 'Tạm ngưng / dùng lại', R), ('u7', 's7', '', RIGHT_IN), ('s7', 'end2'),
    ('u3', 's2', '', BT), ('s2', 'u4'), ('u4', 's3', '', BL), ('s3', 'd1'),
    ('d1', 's5', 'Hợp lệ', D), ('d1', 's4', 'Không hợp lệ', R), ('s4', 'u4', '', {'loop': 1080}),
    ('s5', 's6'), ('s6', 'end1')])

# ---------- UC016 Quản lý chương trình khuyến mãi ----------
build('act_quan_ly_khuyen_mai', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Quản lý chọn "Khuyến mãi"'),
    ('s1', 'S', 0, 2, 'Hiển thị bảng khuyến mãi theo tab trạng thái'),
    ('d0', 'U', 0, 3, 'D'),
    ('u3', 'U', 0, 4, 'Bấm "Thêm khuyến mãi" hoặc "Sửa"'),
    ('u7', 'U', 1, 4, 'Bấm "Tạm ngưng" / "Chạy lại" / "Xóa", xác nhận'),
    ('s7', 'S', 1, 4, 'Đổi trạng thái hoặc xóa (đã có đơn áp thì báo lỗi)'),
    ('end2', 'S', 1, 5, 'END'),
    ('s2', 'S', 0, 5, 'Hiển thị hộp "Thêm khuyến mãi" / "Sửa khuyến mãi"'),
    ('u4', 'U', 0, 6, 'Nhập tên, mức giảm, số kg, thời gian chạy; bấm "Lưu"'),
    ('s3', 'S', 0, 7, 'Kiểm tra tên, ngày, mức giảm 1–100%, số kg'),
    ('d1', 'S', 0, 8, 'D'),
    ('s4', 'S', 1, 8, 'Báo lỗi, vd "Tên chương trình khuyến mãi ... đã tồn tại"'),
    ('s5', 'S', 0, 9, 'Lưu chương trình khuyến mãi'),
    ('s6', 'S', 0, 10, 'Báo "Đã thêm khuyến mãi" / "Đã lưu", tải lại bảng'),
    ('end1', 'S', 0, 11, 'END'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 'd0'),
    ('d0', 'u3', 'Thêm / sửa', D), ('d0', 'u7', 'Đổi trạng thái / xóa', R), ('u7', 's7', '', RIGHT_IN), ('s7', 'end2'),
    ('u3', 's2', '', BT), ('s2', 'u4'), ('u4', 's3', '', BL), ('s3', 'd1'),
    ('d1', 's5', 'Hợp lệ', D), ('d1', 's4', 'Không hợp lệ', R), ('s4', 'u4', '', {'loop': 1080}),
    ('s5', 's6'), ('s6', 'end1')])

# ---------- UC017 Tra cứu lịch sử giao nhận ----------
build('act_lich_su_giao_nhan', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Nhân viên giao nhận chọn "Việc giao nhận"'),
    ('s1', 'S', 0, 2, 'Tải lượt đang làm và lịch sử của chính shipper'),
    ('u2', 'U', 0, 3, 'Chọn tab "Lịch sử"'),
    ('s2', 'S', 0, 4, 'Hiển thị lượt đã kết thúc, mới nhất trước'),
    ('u3', 'U', 0, 5, 'Chọn "Tất cả" / "Xong" / "Thất bại", nhập từ khóa'),
    ('s3', 'S', 0, 6, 'Lọc theo kết quả và mã đơn, tên, SĐT, địa chỉ'),
    ('d1', 'S', 0, 7, 'D'),
    ('s4', 'S', 1, 7, 'Báo "Không có lượt nào khớp bộ lọc."'),
    ('s5', 'S', 0, 8, 'Hiển thị thẻ lượt: khách, địa chỉ, đồ, giờ xong'),
    ('u4', 'U', 0, 9, 'Xem lượt, bấm số điện thoại gọi khách nếu cần'),
    ('en', 'U', 0, 10, 'END'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 'u2'), ('u2', 's2'), ('s2', 'u3'), ('u3', 's3'), ('s3', 'd1'),
    ('d1', 's5', 'Có lượt khớp', D), ('d1', 's4', 'Không có', R), ('s4', 'u3', '', {'loop': 1080}),
    ('s5', 'u4'), ('u4', 'en')])
print('xong')
