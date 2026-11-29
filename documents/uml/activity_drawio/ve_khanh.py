# Sơ đồ hoạt động phần Khánh: UC001, UC006, UC007, UC008
# Dùng: python3 ve_khanh.py  -> tạo act_*.drawio cạnh file này
from activity_kit import *

L = {'style': 'exitX=0;exitY=0.5;entryX=0;entryY=0.5;'}   # ra cạnh trái, vào cạnh trái (điểm gãy thêm bằng left_route)

# activity_kit chỉ vòng được mép phải: thêm 2 điểm gãy ở mép trái (x) cho cạnh nguồn -> đích trong file .drawio đã dựng
def left_route(name, src, dst, x, y1, y2, pos=-0.9):   # pos: chỗ đặt nhãn dọc cạnh (-1 = đầu nguồn)
    import os, re
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), name + '.drawio')
    xml = open(p, encoding='utf8').read()
    pat = r'(source="%s" target="%s"[^>]*><mxGeometry) (relative="1" as="geometry">)(</mxGeometry>)' % (src, dst)
    pts = f'<Array as="points"><mxPoint x="{x}" y="{y1}"/><mxPoint x="{x}" y="{y2}"/></Array>'
    open(p, 'w', encoding='utf8').write(re.sub(pat, r'\1 x="%s" \2' % pos + pts + r'\3', xml))

# ---------- UC001 Tạo đơn tại quầy ----------
build('act_tao_don_tai_quay', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Nhân viên chọn "Tạo đơn tại quầy"'),
    ('s1', 'S', 0, 2, 'Hiển thị dịch vụ đang hoạt động và khung "Đơn đang tạo"'),
    ('u2', 'U', 0, 3, 'Chọn dịch vụ, nhập số kg / số món'),
    ('s2', 'S', 0, 4, 'Tính thành tiền và tạm tính'),
    ('u3', 'U', 0, 5, 'Nhập SĐT hoặc tên khách, bấm "Tìm"'),
    ('s3', 'S', 0, 6, 'Tìm khách có tài khoản'),
    ('d1', 'S', 0, 7, 'D'),
    ('u4', 'U', 0, 8, 'Chọn khách trong danh sách'),
    ('u5', 'U', 1, 8, 'Nhập tên khách mới'),
    ('d2', 'U', 0, 9, 'D'),
    ('u6', 'U', 1, 10, 'Chọn "Giao tận nhà"'),
    ('s4', 'S', 0, 11, 'Điền sẵn địa chỉ mặc định, phường kèm phí, giờ giao sớm nhất'),
    ('u7', 'U', 0, 12, 'Ghi chú tình trạng, chọn khuyến mãi, bấm "Tạo đơn"'),
    ('s5', 'S', 0, 13, 'Kiểm tra dịch vụ, khách, địa chỉ, phường, giờ giao'),
    ('d3', 'S', 0, 14, 'D'),
    ('s6', 'S', 1, 14, 'Báo lỗi, vd "Chưa chọn dịch vụ nào."'),
    ('s7', 'S', 0, 15, 'Lưu đơn "Đã nhận – chờ kiểm", chi tiết, phí giao, khuyến mãi'),
    ('s8', 'S', 0, 16, 'Ghi nhật ký đơn, hiển thị "Đã tiếp nhận đơn"'),
    ('u8', 'U', 0, 17, 'In phiếu biên nhận, bấm "Kiểm đồ ngay"'),
    ('en', 'U', 0, 18, 'END'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 'u2'), ('u2', 's2'), ('s2', 'u3'), ('u3', 's3'), ('s3', 'd1'),
    ('d1', 'u4', 'Tìm thấy'), ('d1', 'u5', 'Không thấy', R), ('u4', 'd2'), ('u5', 'd2', '', BT),
    ('d2', 'u7', 'Khách tới lấy', D), ('d2', 'u6', 'Giao tận nhà', R), ('u6', 's4'), ('s4', 'u7'), ('u7', 's5'), ('s5', 'd3'),
    ('d3', 's7', 'Hợp lệ', D), ('d3', 's6', 'Không hợp lệ', R), ('s6', 'u7', '', {'loop': 1080}),
    ('s7', 's8'), ('s8', 'u8'), ('u8', 'en')])

# ---------- UC006 Đặt hàng ----------
build('act_dat_hang', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Khách hàng bấm "Đặt lịch lấy đồ"'),
    ('s1', 'S', 0, 2, 'Tải giỏ, địa chỉ, buổi, khuyến mãi; chọn sẵn địa chỉ và giờ gần nhất'),
    ('u2', 'U', 0, 3, 'Chọn cách gửi đồ và giờ hẹn'),
    ('s2', 'S', 0, 4, 'Làm mờ buổi đã qua, đẩy giờ giao về buổi hợp lệ'),
    ('u3', 'U', 0, 5, 'Chọn cách nhận lại và giờ giao'),
    ('s3', 'S', 0, 6, 'Chỉ cho buổi giao cách ít nhất 2 buổi, tính phí giao nhận'),
    ('u4', 'U', 0, 7, 'Chọn địa chỉ, ghi chú, mã khuyến mãi'),
    ('s4', 'S', 0, 8, 'Tính tổng tạm tính, trừ ưu đãi nếu đủ số kg'),
    ('u5', 'U', 0, 9, 'Bấm "Xác nhận đặt lịch"'),
    ('s5', 'S', 0, 10, 'Kiểm tra tài khoản, giờ hẹn, địa chỉ, phường, khuyến mãi'),
    ('d1', 'S', 0, 11, 'D'),
    ('s6', 'S', 1, 11, 'Báo lỗi, vd "Buổi giao phải cách buổi lấy ít nhất 2 buổi"'),
    ('s7', 'S', 0, 12, 'Lưu đơn "Chờ tiếp nhận", ghi nhật ký, xoá giỏ'),
    ('s8', 'S', 0, 13, 'Hiển thị "Đặt lịch thành công"'),
    ('en', 'S', 0, 14, 'END'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 'u2'), ('u2', 's2'), ('s2', 'u3'), ('u3', 's3'), ('s3', 'u4'), ('u4', 's4'),
    ('s4', 'u5'), ('u5', 's5'), ('s5', 'd1'),
    ('d1', 's7', 'Hợp lệ', D), ('d1', 's6', 'Không hợp lệ', R), ('s6', 'u2', '', {'loop': 1080}),
    ('s7', 's8'), ('s8', 'en')])

# ---------- UC007 Quản lý đơn hàng ----------
build('act_quan_ly_don_hang', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Nhân viên chọn "Đơn hàng"'),
    ('s1', 'S', 0, 2, 'Hiển thị đơn nhóm "Đang xử lý" kèm nút "Việc tiếp"'),
    ('u2', 'U', 0, 3, 'Tìm, đổi nhóm, lọc trạng thái, sắp xếp, đổi kiểu xem'),
    ('s2', 'S', 0, 4, 'Lọc, sắp xếp, gắn nhãn "Quá hạn giữ đồ"'),
    ('u3', 'U', 0, 5, 'Chọn đơn "Đã nhận – chờ kiểm"'),
    ('d1', 'U', 0, 6, 'D'),
    ('u4', 'U', 1, 6, 'Bấm "Hủy đơn", xác nhận'),
    ('s3', 'S', 1, 7, 'Đơn sang "Đã hủy", đóng lượt lấy / giao'),
    ('enh', 'S', 1, 8, 'END'),
    ('u5', 'U', 0, 7, 'Bấm "Kiểm đồ"'),
    ('s4', 'S', 0, 8, 'Hiển thị màn Kiểm đồ: món, cân thực tế, tình trạng, ảnh'),
    ('u6', 'U', 0, 9, 'Cân lại, ghi tình trạng, chụp ảnh, thêm dịch vụ phát sinh'),
    ('u7', 'U', 0, 10, 'Bấm "Xong kiểm đồ, sang Đang giặt", "Chốt"'),
    ('s5', 'S', 0, 11, 'Lưu số lượng, tình trạng; đơn sang "Đang giặt sấy"'),
    ('u8', 'U', 0, 12, 'Giặt sấy xong, bấm "Giặt xong"'),
    ('s6', 'S', 0, 13, 'Đơn sang "Đã xong – chờ nhận", ghi ngày giặt xong'),
    ('u9', 'U', 0, 14, 'Khách tới lấy: chọn phương thức, bấm "Thu … và trả đồ"'),
    ('s7', 'S', 0, 15, 'Kiểm tra trạng thái đơn, đã thu chưa, phương thức'),
    ('d2', 'S', 0, 16, 'D'),
    ('s8', 'S', 1, 16, 'Báo lỗi, vd "Chọn phương thức thanh toán"'),
    ('s9', 'S', 0, 17, 'Lưu thanh toán, đơn sang "Hoàn tất", ghi nhật ký'),
    ('s10', 'S', 0, 18, 'Báo "Đã thu tiền, đơn hoàn tất"'),
    ('en', 'S', 0, 19, 'END'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 'u2'), ('u2', 's2'), ('s2', 'u3'), ('u3', 'd1'),
    ('d1', 'u5', 'Kiểm đồ', D), ('d1', 'u4', 'Hủy', R), ('u4', 's3'), ('s3', 'enh', '', BT),
    ('u5', 's4'), ('s4', 'u6'), ('u6', 'u7'), ('u7', 's5'), ('s5', 'u8'), ('u8', 's6'), ('s6', 'u9'), ('u9', 's7'), ('s7', 'd2'),
    ('d2', 's9', 'Hợp lệ', D), ('d2', 's8', 'Không hợp lệ', R), ('s8', 'u9', '', {'loop': 1080}),
    ('s9', 's10'), ('s10', 'en')])

# ---------- UC008 Tra cứu đơn hàng ----------
build('act_tra_cuu_don_hang', [
    ('st', 'U', 0, 0, 'START'),
    ('d0', 'U', 0, 1, 'D'),
    ('u1', 'U', 0, 2, 'Khách vãng lai bấm "Tra cứu đơn"'),
    ('s1', 'S', 0, 3, 'Hiển thị ô "Mã đơn" và "Số điện thoại"'),
    ('u2', 'U', 0, 4, 'Nhập mã đơn, SĐT lúc đặt, bấm "Tra cứu"'),
    ('s2', 'S', 0, 5, 'Tìm đơn theo mã, so SĐT khách / người nhận'),
    ('d1', 'S', 0, 6, 'D'),
    ('s3', 'S', 1, 6, 'Báo "Không tìm thấy đơn … với số điện thoại này"'),
    ('d2', 'S', 0, 7, 'D'),
    ('s4', 'S', 0, 8, 'Che tên, bỏ SĐT, địa chỉ, ảnh, số tiền'),
    ('s5', 'S', 1, 8, 'Giữ bản đầy đủ'),
    ('s6', 'S', 0, 9, 'Hiển thị trạng thái, tiến trình, đồ đã gửi'),
    ('ent', 'S', 0, 10, 'END'),
    ('u5', 'U', 0, 11, 'Khách hàng chọn "Đơn của tôi"'),
    ('s7', 'S', 0, 12, 'Tải đơn của khách, chia "Đang xử lý" / "Đã xong"'),
    ('u6', 'U', 0, 13, 'Bấm một đơn trong danh sách'),
    ('s8', 'S', 0, 14, 'Hiển thị chi tiết, tiền, ảnh kiểm đồ, lịch sử đơn'),
    ('en', 'S', 0, 15, 'END'),
], [('st', 'd0'), ('d0', 'u1', 'Khách vãng lai', D), ('d0', 'u5', 'Khách hàng', L),
    ('u1', 's1'), ('s1', 'u2'), ('u2', 's2'), ('s2', 'd1'),
    ('d1', 'd2', 'Khớp', D), ('d1', 's3', 'Không khớp', R), ('s3', 'u2', '', {'loop': 1080}),
    ('d2', 's4', 'Người lạ', D), ('d2', 's5', 'Chủ đơn', R), ('s4', 's6'), ('s5', 's6', '', BR), ('s6', 'ent'),
    ('u5', 's7'), ('s7', 'u6'), ('u6', 's8'), ('s8', 'en')])
left_route('act_tra_cuu_don_hang', 'd0', 'u5', 34, TOP + STEP + 27, TOP + 11 * STEP + 27)   # nhánh "Đã đăng nhập" chạy sát mép trái
print('xong')
