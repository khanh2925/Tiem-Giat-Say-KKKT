# Sơ đồ hoạt động phần Khôi: UC003, UC018, UC019, UC020, UC021, UC022
# Dùng: python3 ve_khoi.py  -> tạo các file act_*.drawio cạnh file này
from activity_kit import *

UP = {'style': 'exitX=0.5;exitY=0;entryX=1;entryY=0.5;'}    # ô lỗi cột phụ: ra đỉnh, đi thẳng lên vào cạnh phải ô hộp thoại
RT = {'style': 'exitX=1;exitY=0.5;entryX=0.5;entryY=0;'}    # ra cạnh phải, vào đỉnh ô bên phải
BLA = {'style': 'exitX=0.5;exitY=1;entryX=0;entryY=0.5;'}   # ra đáy, vào cạnh trái

# ---------- UC003 Quản lý loại dịch vụ ----------
build('act_quan_ly_loai_dich_vu', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Quản lý chọn "Dịch vụ", bấm "Sửa danh mục"'),
    ('s1', 'S', 0, 2, 'Mở hộp thoại "Danh mục dịch vụ" kèm số dịch vụ mỗi loại'),
    ('d0', 'U', 0, 3, 'D'),
    ('u2', 'U', 0, 4, 'Nhập tên mới bấm "Thêm", hoặc sửa tên một loại'),
    ('u3', 'U', 1, 4, 'Bấm "Xóa" ở loại không còn dịch vụ, xác nhận'),
    ('s2', 'S', 0, 5, 'Kiểm tra tên không trống, không trùng; loại xóa không còn dịch vụ'),
    ('d1', 'S', 0, 6, 'D'),
    ('s3', 'S', 1, 6, 'Báo lỗi, vd "Loại dịch vụ \'...\' đã tồn tại"'),
    ('s4', 'S', 0, 7, 'Lưu thêm / đổi tên hoặc xóa loại dịch vụ'),
    ('s5', 'S', 0, 8, 'Báo "Đã thêm" / "Đã đổi tên" / "Đã xóa", tải lại danh mục'),
    ('u4', 'U', 0, 9, 'Bấm "Đóng"'),
    ('en', 'U', 0, 10, 'END'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 'd0'),
    ('d0', 'u2', 'Thêm / đổi tên', D), ('d0', 'u3', 'Xóa', R),
    ('u2', 's2', '', BLA), ('u3', 's2', '', BT), ('s2', 'd1'),
    ('d1', 's4', 'Hợp lệ', D), ('d1', 's3', 'Không hợp lệ', R), ('s3', 's1', '', {'loop': 1080}),
    ('s4', 's5'), ('s5', 'u4'), ('u4', 'en')])

# ---------- UC018 Quản lý dịch vụ ----------
build('act_quan_ly_dich_vu', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Quản lý chọn "Dịch vụ"'),
    ('s1', 'S', 0, 2, 'Hiển thị danh mục và bảng dịch vụ (cả dịch vụ tạm ngưng)'),
    ('d0', 'U', 0, 3, 'D'),
    ('u2', 'U', 0, 4, 'Bấm "Thêm dịch vụ" hoặc "Sửa"'),
    ('u3', 'U', 1, 4, 'Bấm "Tạm ngưng" / "Dùng lại", xác nhận'),
    ('s7', 'S', 1, 4, 'Đảo trạng thái bán, lưu dịch vụ'),
    ('s2', 'S', 0, 5, 'Hiển thị hộp thoại "Thêm dịch vụ" / "Sửa dịch vụ"'),
    ('u4', 'U', 0, 6, 'Nhập tên, danh mục, giá, đơn vị, mô tả, ảnh; bấm "Lưu"'),
    ('s3', 'S', 0, 7, 'Kiểm tra tên, danh mục, giá > 0, đơn vị, trùng tên'),
    ('d1', 'S', 0, 8, 'D'),
    ('s4', 'S', 1, 8, 'Báo lỗi, vd "Đã có dịch vụ tên ..."'),
    ('s5', 'S', 0, 9, 'Lưu dịch vụ vào cơ sở dữ liệu'),
    ('s6', 'S', 0, 10, 'Báo "Đã thêm ..." / "Đã lưu", đóng hộp thoại'),
    ('s8', 'S', 0, 11, 'Tải lại bảng dịch vụ'),
    ('en', 'S', 0, 12, 'END'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 'd0'),
    ('d0', 'u2', 'Thêm / sửa', D), ('d0', 'u3', 'Bật / tắt bán', R), ('u3', 's7'),
    ('u2', 's2', '', BLA), ('s2', 'u4', '', BR), ('u4', 's3', '', BLA), ('s3', 'd1'),
    ('d1', 's5', 'Hợp lệ', D), ('d1', 's4', 'Không hợp lệ', R), ('s4', 's2', '', UP),
    ('s5', 's6'), ('s6', 's8'), ('s7', 's8', '', {'loop': 1070}), ('s8', 'en')])

# ---------- UC019 Quản lý đánh giá ----------
build('act_quan_ly_danh_gia', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Quản lý chọn "Đánh giá"'),
    ('s1', 'S', 0, 2, 'Hiển thị điểm trung bình, số đánh giá theo sao và danh sách'),
    ('u2', 'U', 0, 3, 'Lọc theo số sao hoặc tìm tên khách, mã đơn, nội dung'),
    ('s2', 'S', 0, 4, 'Hiển thị các đánh giá khớp'),
    ('u3', 'U', 0, 5, 'Bấm "Ẩn" (xác nhận) hoặc "Hiện lại" ở một đánh giá'),
    ('s3', 'S', 0, 6, 'Đảo cờ ẩn của đánh giá, lưu lại'),
    ('d1', 'S', 0, 7, 'D'),
    ('s4', 'S', 0, 8, 'Báo "Đã ẩn đánh giá", gắn nhãn "Đã ẩn"'),
    ('s5', 'S', 1, 8, 'Báo "Đã hiện lại đánh giá"'),
    ('s6', 'S', 0, 9, 'Tính lại điểm trung bình theo đánh giá đang hiện'),
    ('en', 'S', 0, 10, 'END'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 'u2'), ('u2', 's2'), ('s2', 'u3'), ('u3', 's3'), ('s3', 'd1'),
    ('d1', 's4', 'Đã ẩn', D), ('d1', 's5', 'Đã hiện lại', RT),
    ('s4', 's6'), ('s5', 's6', '', BR), ('s6', 'en')])

# ---------- UC020 Đánh giá ----------
build('act_danh_gia', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Khách hàng chọn "Đánh giá đơn" hoặc "Đánh giá đơn này"'),
    ('s1', 'S', 0, 2, 'Hiển thị đơn đã hoàn tất: tab "Chờ đánh giá", "Đã đánh giá"'),
    ('u2', 'U', 0, 3, 'Chọn một đơn ở tab "Chờ đánh giá"'),
    ('s2', 'S', 0, 4, 'Hiển thị đồ đã gửi và khung "Đơn này thế nào?"'),
    ('u3', 'U', 0, 5, 'Chọn số sao, góp ý; bấm "Gửi đánh giá"'),
    ('s3', 'S', 0, 6, 'Kiểm tra số sao, đơn của mình, đã hoàn thành, chưa đánh giá'),
    ('d1', 'S', 0, 7, 'D'),
    ('s4', 'S', 1, 7, 'Báo lỗi, vd "Đơn hàng này đã được đánh giá rồi"'),
    ('s5', 'S', 0, 8, 'Lưu đánh giá (số sao, nhận xét, giờ gửi)'),
    ('s6', 'S', 0, 9, 'Chuyển tab "Đã đánh giá", báo "Cảm ơn bạn! ..."'),
    ('en', 'S', 0, 10, 'END'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 'u2'), ('u2', 's2'), ('s2', 'u3'), ('u3', 's3', '', BLA), ('s3', 'd1'),
    ('d1', 's5', 'Hợp lệ', D), ('d1', 's4', 'Không hợp lệ', R), ('s4', 'u3', '', {'loop': 1080}),
    ('s5', 's6'), ('s6', 'en')])

# ---------- UC021 Tạo yêu cầu hỗ trợ ----------
build('act_tao_yeu_cau_ho_tro', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Khách hàng chọn "Hỗ trợ"'),
    ('s1', 'S', 0, 2, 'Hiển thị yêu cầu theo tab "Đang mở" / "Đã xong", tự làm mới 20 giây'),
    ('d0', 'U', 0, 3, 'D'),
    ('u2', 'U', 0, 4, 'Bấm "Tạo"'),
    ('u3', 'U', 1, 4, 'Chọn yêu cầu, nhập "Nhắn thêm cho tiệm…", bấm "Gửi"'),
    ('s7', 'S', 1, 4, 'Nối tin nhắn kèm giờ, đưa yêu cầu về "Mới"'),
    ('s2', 'S', 0, 5, 'Mở hộp thoại "Tạo yêu cầu hỗ trợ"'),
    ('u4', 'U', 0, 6, 'Chọn đơn liên quan (nếu có), chủ đề, nhập nội dung; bấm "Gửi yêu cầu"'),
    ('s3', 'S', 0, 7, 'Kiểm tra chủ đề, nội dung; đơn liên quan là của khách'),
    ('d1', 'S', 0, 8, 'D'),
    ('s4', 'S', 1, 8, 'Báo lỗi, vd "Đơn hàng này không thuộc về khách hàng"'),
    ('s5', 'S', 0, 9, 'Lưu yêu cầu trạng thái "Mới" (PENDING)'),
    ('s6', 'S', 0, 10, 'Tải lại, mở tab "Đang mở", chọn yêu cầu vừa gửi'),
    ('en', 'S', 0, 11, 'END'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 'd0'),
    ('d0', 'u2', 'Tạo mới', D), ('d0', 'u3', 'Nhắn thêm', R), ('u3', 's7'),
    ('u2', 's2', '', BLA), ('s2', 'u4', '', BR), ('u4', 's3', '', BLA), ('s3', 'd1'),
    ('d1', 's5', 'Hợp lệ', D), ('d1', 's4', 'Không hợp lệ', R), ('s4', 's2', '', UP),
    ('s5', 's6'), ('s7', 's6', '', {'loop': 1070}), ('s6', 'en')])

# ---------- UC022 Xử lý yêu cầu hỗ trợ ----------
build('act_xu_ly_yeu_cau_ho_tro', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Nhân viên chọn "Hỗ trợ"'),
    ('s1', 'S', 0, 2, 'Hiển thị yêu cầu theo tab trạng thái, tự làm mới 20 giây'),
    ('u2', 'U', 0, 3, 'Lọc, tìm và chọn một yêu cầu'),
    ('s2', 'S', 0, 4, 'Hiển thị nội dung, phản hồi cũ, tin khách nhắn thêm'),
    ('u3', 'U', 0, 5, 'Nhập nội dung trả lời khách'),
    ('d0', 'U', 0, 6, 'D'),
    ('u4', 'U', 0, 7, 'Bấm "Gửi phản hồi"'),
    ('u5', 'U', 1, 7, 'Bấm "Đánh dấu đã xử lý"'),
    ('s3', 'S', 0, 8, 'Lưu phản hồi, chuyển "Đang xử lý"'),
    ('s4', 'S', 1, 8, 'Lưu, chuyển "Đã xử lý", ghi giờ xử lý'),
    ('s5', 'S', 0, 9, 'Báo kết quả, cập nhật danh sách yêu cầu'),
    ('en', 'S', 0, 10, 'END'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 'u2'), ('u2', 's2'), ('s2', 'u3'), ('u3', 'd0'),
    ('d0', 'u4', 'Trả lời', D), ('d0', 'u5', 'Đã xong', R),
    ('u4', 's3', '', BLA), ('u5', 's4', '', RT),
    ('s3', 's5'), ('s4', 's5', '', BR), ('s5', 'en')])
print('xong')
