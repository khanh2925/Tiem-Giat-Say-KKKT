# Sơ đồ hoạt động phần Thanh: UC004, UC009–UC014
# Dùng: python3 ve_thanh.py  -> tạo các file act_*.drawio cạnh file này
import os
from activity_kit import *

LEFT = {'style': 'exitX=0;exitY=0.5;entryX=0;entryY=0.5;'}       # ra trái, chạy dọc mép trái, vào cạnh trái
TOP_IN = {'style': 'exitX=1;exitY=0.5;entryX=0.5;entryY=0;'}     # ra phải rồi xuống vào đỉnh ô
DOWN_L = {'style': 'exitX=0;exitY=0.5;entryX=0.5;entryY=0;'}     # ra trái rồi xuống vào đỉnh ô
UB = {'style': 'exitX=0.5;exitY=1;entryX=0;entryY=0.5;'}         # ra đáy rồi sang phải vào cạnh trái ô

_build = build
def build(name, nodes, edges):
    """Như build của activity_kit, thêm 'pts': [(x, hàng)] để cạnh đi qua các điểm gãy (y = giữa hàng)."""
    _build(name, nodes, edges)
    f = os.path.join(os.path.dirname(os.path.abspath(__file__)), name + '.drawio'); xml = open(f, encoding='utf8').read()
    for i, e in enumerate(edges):
        if len(e) > 3 and 'pts' in e[3]:
            pts = ''.join(f'<mxPoint x="{x}" y="{TOP + r * STEP + 27}"/>' for x, r in e[3]['pts'])
            head = f'<mxCell id="e{i}" '
            k = xml.index(head); g = xml.index('<mxGeometry relative="1" as="geometry">', k) + len('<mxGeometry relative="1" as="geometry">')
            xml = xml[:g] + f'<Array as="points">{pts}</Array>' + xml[g:]
    open(f, 'w', encoding='utf8').write(xml)

# ---------- UC004 Phân công giao nhận ----------
build('act_phan_cong_giao_nhan', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Nhân viên chọn "Giao nhận"'),
    ('s1', 'S', 0, 2, 'Hiển thị tab "Chưa phân công": lượt lấy / giao gom theo phường'),
    ('s2', 'S', 0, 3, 'Chọn sẵn ngày & buổi đi, shipper ít lượt nhất; tô đỏ lịch quá hẹn'),
    ('u2', 'U', 0, 4, 'Tích Lấy đồ / Giao đồ, tìm; tích lượt hoặc cả phường'),
    ('u3', 'U', 0, 5, 'Đổi ngày & buổi đi, chọn shipper, bấm "Phân công N lượt"'),
    ('d1', 'S', 0, 6, 'D'),
    ('s3', 'S', 0, 7, 'Hỏi "Đã xác nhận với khách chưa?"'),
    ('d2', 'U', 1, 8, 'D'),
    ('s4', 'S', 0, 9, 'Gửi từng lượt kèm confirmedWithCustomer'),
    ('s5', 'S', 0, 10, 'Kiểm tra đơn, ngày, buổi, shipper; khác lịch thì phải đã xác nhận'),
    ('d3', 'S', 0, 11, 'D'),
    ('s6', 'S', 1, 11, 'Báo lỗi, vd "Buổi ... hôm nay đã qua, chọn buổi hoặc ngày khác"'),
    ('s7', 'S', 0, 12, 'Đi khác lịch: đổi lịch hẹn của đơn, ghi nhật ký'),
    ('s8', 'S', 0, 13, 'Tạo lượt "Đã phân công", ghi nhật ký đơn'),
    ('s9', 'S', 0, 14, 'Báo "Đã phân công N lượt cho ...", tải lại'),
    ('en', 'S', 0, 15, 'END'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 's2'), ('s2', 'u2'), ('u2', 'u3'),
    ('u3', 'd1', '', {'style': 'exitX=0.5;exitY=1;entryX=0;entryY=0.5;'}),
    ('d1', 's3', 'Khác lịch hẹn', D), ('d1', 's4', 'Đúng lịch hẹn', {'style': 'exitX=1;exitY=0.5;entryX=1;entryY=0.5;jettySize=90;'}),
    ('s3', 'd2', '', {'style': 'exitX=0.5;exitY=1;entryX=1;entryY=0.5;'}), ('d2', 'u3', 'Chưa', LEFT), ('d2', 's4', 'Đã xác nhận', BL),
    ('s4', 's5'), ('s5', 'd3'),
    ('d3', 's7', 'Hợp lệ', D), ('d3', 's6', 'Không hợp lệ', R), ('s6', 's1', '', {'loop': 1080}),
    ('s7', 's8'), ('s8', 's9'), ('s9', 'en')])

# ---------- UC009 Đăng ký tài khoản ----------
build('act_dang_ky', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Khách bấm "Đăng nhập" trên thanh trên cùng'),
    ('s1', 'S', 0, 2, 'Hiển thị trang "Đăng nhập"'),
    ('u2', 'U', 0, 3, 'Bấm "Đăng ký"'),
    ('s2', 'S', 0, 4, 'Hiển thị khung "Tạo tài khoản"'),
    ('u3', 'U', 0, 5, 'Nhập họ tên, SĐT, email, mật khẩu; bấm "Tạo tài khoản"'),
    ('s3', 'S', 0, 6, 'Kiểm tra các ô nhập trên form'),
    ('d1', 'S', 0, 7, 'D'),
    ('s4', 'S', 1, 7, 'Báo dưới ô, vd "Chưa nhập họ tên."'),
    ('s5', 'S', 0, 8, 'Kiểm tra email, SĐT chưa có tài khoản dùng'),
    ('d2', 'S', 0, 9, 'D'),
    ('s6', 'S', 1, 9, 'Báo "Email đã được sử dụng" / "Số điện thoại đã được sử dụng"'),
    ('s7', 'S', 0, 10, 'Lưu tài khoản khách hàng (mật khẩu băm BCrypt)'),
    ('s8', 'S', 0, 11, 'Gắn các đơn tại quầy cùng SĐT vào tài khoản'),
    ('s9', 'S', 0, 12, 'Tự đăng nhập, về trang "Dịch vụ & bảng giá"'),
    ('en', 'S', 0, 13, 'END'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 'u2'), ('u2', 's2'), ('s2', 'u3'), ('u3', 's3', '', UB), ('s3', 'd1'),
    ('d1', 's5', 'Hợp lệ', D), ('d1', 's4', 'Không hợp lệ', R), ('s4', 'u3', '', {'loop': 1060}),
    ('s5', 'd2'), ('d2', 's7', 'Chưa dùng', D), ('d2', 's6', 'Đã dùng', R), ('s6', 'u3', '', {'loop': 1085}),
    ('s7', 's8'), ('s8', 's9'), ('s9', 'en')])

# ---------- UC010 Quản lý thông tin cá nhân ----------
# Riêng sơ đồ này: dời cột người dùng sang phải để chừa lề trái cho 2 nhánh đi dọc xuống
X[('U', 0)], W[('U', 0)] = 210, 190
build('act_thong_tin_ca_nhan', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Khách hàng chọn "Tài khoản"'),
    ('s1', 'S', 0, 2, 'Hiển thị Thông tin cá nhân, Sổ địa chỉ, Đổi mật khẩu'),
    ('d1', 'U', 0, 3, 'D'),
    ('u2', 'U', 0, 4, 'Bấm "Sửa", sửa họ tên, SĐT, ngày sinh; bấm "Lưu"'),
    ('s2', 'S', 0, 5, 'Kiểm tra họ tên, SĐT 10 số và chưa ai dùng'),
    ('d2', 'S', 0, 6, 'D'),
    ('s3', 'S', 1, 6, 'Báo lỗi, vd "Số điện thoại đã được sử dụng"'),
    ('s4', 'S', 0, 7, 'Lưu, báo "Đã lưu thông tin cá nhân."'),
    ('x1', 'S', 1, 7, 'END'),
    ('u3', 'U', 0, 8, 'Bấm "Thêm" ở Sổ địa chỉ, chọn phường, nhập số nhà; bấm "Lưu"'),
    ('s5', 'S', 0, 9, 'Kiểm tra khu vực giao nhận đang phục vụ'),
    ('d3', 'S', 0, 10, 'D'),
    ('s6', 'S', 1, 10, 'Báo "Khu vực ... đang tạm ngưng phục vụ"'),
    ('s7', 'S', 0, 11, 'Lưu địa chỉ (mặc định thì bỏ mặc định cũ), báo "Đã thêm địa chỉ."'),
    ('x2', 'S', 1, 11, 'END'),
    ('u4', 'U', 0, 12, 'Nhập mật khẩu mới 2 lần, bấm "Đổi mật khẩu"'),
    ('s8', 'S', 0, 13, 'Kiểm tra ít nhất 6 ký tự, hai ô khớp nhau'),
    ('d4', 'S', 0, 14, 'D'),
    ('s9', 'S', 1, 14, 'Báo "Hai ô mật khẩu mới chưa khớp."'),
    ('s10', 'S', 0, 15, 'Lưu mật khẩu (băm BCrypt), báo "Đã đổi mật khẩu..."'),
    ('x3', 'S', 1, 15, 'END'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 'd1'),
    ('d1', 'u2', 'Sửa thông tin', D), ('d1', 'u3', 'Địa chỉ', {'style': 'exitX=0;exitY=0.5;entryX=0;entryY=0.5;', 'pts': [(82, 3), (82, 8)]}),
    ('d1', 'u4', 'Mật khẩu', {'style': 'exitX=0;exitY=0.5;entryX=0;entryY=0.5;', 'pts': [(48, 3), (48, 12)]}),
    ('u2', 's2', '', UB), ('s2', 'd2'), ('d2', 's4', 'Hợp lệ', D), ('d2', 's3', 'Không hợp lệ', R), ('s3', 'u2', '', {'loop': 1080}), ('s4', 'x1'),
    ('u3', 's5', '', UB), ('s5', 'd3'), ('d3', 's7', 'Hợp lệ', D), ('d3', 's6', 'Không hợp lệ', R), ('s6', 'u3', '', {'loop': 1080}), ('s7', 'x2'),
    ('u4', 's8', '', UB), ('s8', 'd4'), ('d4', 's10', 'Hợp lệ', D), ('d4', 's9', 'Không hợp lệ', R), ('s9', 'u4', '', {'loop': 1080}), ('s10', 'x3')])
X[('U', 0)], W[('U', 0)] = 150, 200

# ---------- UC011 Quản lý giỏ dịch vụ ----------
build('act_gio_dich_vu', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Khách hàng mở "Dịch vụ & bảng giá"'),
    ('s1', 'S', 0, 2, 'Hiển thị dịch vụ theo danh mục và giỏ hiện tại'),
    ('u2', 'U', 0, 3, 'Bấm "Thêm" trên thẻ dịch vụ'),
    ('d1', 'S', 0, 4, 'D'),
    ('s2', 'S', 1, 4, 'Chuyển sang trang đăng nhập'),
    ('x1', 'S', 1, 5, 'END'),
    ('s3', 'S', 0, 5, 'Kiểm tra dịch vụ còn hoạt động'),
    ('d2', 'S', 0, 6, 'D'),
    ('s4', 'S', 1, 6, 'Báo "Dịch vụ đang tạm ngưng"'),
    ('s5', 'S', 0, 7, 'Thêm vào giỏ (đã có thì cộng dồn), báo "Đã thêm ... vào giỏ"'),
    ('u3', 'U', 0, 8, 'Bấm "Xem giỏ"'),
    ('s6', 'S', 0, 9, 'Hiển thị "Giỏ dịch vụ" và tổng tạm tính'),
    ('d3', 'U', 0, 10, 'D'),
    ('u4', 'U', 0, 11, 'Đổi số lượng ở ô tăng giảm'),
    ('u5', 'U', 1, 11, 'Bấm nút xóa, chọn "Xóa"'),
    ('s7', 'S', 0, 12, 'Lưu số lượng, tính lại thành tiền, tạm tính'),
    ('s8', 'S', 1, 12, 'Xóa dòng khỏi giỏ, tải lại giỏ'),
    ('u6', 'U', 0, 13, 'Bấm "Đặt lịch lấy đồ"'),
    ('en', 'U', 0, 14, 'END'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 'u2'), ('u2', 'd1', '', UB),
    ('d1', 's3', 'Đã đăng nhập', D), ('d1', 's2', 'Chưa đăng nhập', R), ('s2', 'x1'),
    ('s3', 'd2'), ('d2', 's5', 'Còn hoạt động', D), ('d2', 's4', 'Tạm ngưng', R), ('s4', 'u2', '', {'loop': 1080}),
    ('s5', 'u3'), ('u3', 's6'), ('s6', 'd3'),
    ('d3', 'u4', 'Sửa số lượng', D), ('d3', 'u5', 'Bỏ dịch vụ', R),
    ('u4', 's7', '', BL), ('u5', 's8', '', TOP_IN),
    ('s7', 'u6', '', {'style': 'exitX=0.5;exitY=1;entryX=1;entryY=0.3;'}),
    ('s8', 'u6', '', {'style': 'exitX=0.5;exitY=1;entryX=1;entryY=0.7;'}),
    ('u6', 'en')])

# ---------- UC012 Quản lý khách hàng ----------
build('act_quan_ly_khach_hang', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Quản lý chọn "Khách hàng"'),
    ('s1', 'S', 0, 2, 'Hiển thị bảng khách, tab Tất cả / Đang hoạt động / Đã khóa'),
    ('u2', 'U', 0, 3, 'Tìm tên, SĐT, email; bấm một khách'),
    ('s2', 'S', 0, 4, 'Hiển thị chi tiết: số đơn, đã chi, đơn gần đây, địa chỉ'),
    ('d1', 'U', 0, 5, 'D'),
    ('u4', 'U', 1, 5, 'Bấm "Khóa" / "Mở khóa", xác nhận'),
    ('s7', 'S', 0, 5, 'Đổi trạng thái, báo "Đã khóa tài khoản"'),
    ('x1', 'S', 1, 5, 'END'),
    ('u3', 'U', 0, 6, 'Bấm "Thêm khách" hoặc "Sửa", nhập thông tin, bấm "Lưu"'),
    ('s3', 'S', 0, 7, 'Kiểm tra họ tên, email, SĐT, mật khẩu'),
    ('d2', 'S', 0, 8, 'D'),
    ('s4', 'S', 1, 8, 'Báo lỗi, vd "Email đã được sử dụng"'),
    ('s5', 'S', 0, 9, 'Lưu khách (khách mới: gắn đơn tại quầy cùng SĐT)'),
    ('s6', 'S', 0, 10, 'Báo "Đã thêm khách" / "Đã lưu thông tin khách", tải lại'),
    ('en', 'S', 0, 11, 'END'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 'u2'), ('u2', 's2'), ('s2', 'd1', '', DOWN_L),
    ('d1', 'u3', 'Thêm / Sửa', D), ('d1', 'u4', 'Khóa', R), ('u4', 's7'), ('s7', 'x1'),
    ('u3', 's3', '', UB), ('s3', 'd2'), ('d2', 's5', 'Hợp lệ', D), ('d2', 's4', 'Không hợp lệ', R), ('s4', 'u3', '', {'loop': 1080}),
    ('s5', 's6'), ('s6', 'en')])

# ---------- UC013 Quản lý nhân viên ----------
build('act_quan_ly_nhan_vien', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Quản lý chọn "Nhân viên"'),
    ('s1', 'S', 0, 2, 'Hiển thị bảng nhân viên theo vai trò và khung "Phân ca"'),
    ('u2', 'U', 0, 3, 'Tìm tên / SĐT, lọc vai trò, ca làm'),
    ('s2', 'S', 0, 4, 'Lọc bảng nhân viên'),
    ('d1', 'U', 0, 5, 'D'),
    ('u4', 'U', 1, 5, 'Bấm "Cho nghỉ" / "Đi làm lại", xác nhận'),
    ('s7', 'S', 0, 5, 'Đổi "Đã nghỉ" / "Đang làm", khóa / mở đăng nhập'),
    ('x1', 'S', 1, 5, 'END'),
    ('u3', 'U', 0, 6, 'Bấm "Thêm nhân viên" hoặc "Sửa", nhập, bấm "Lưu"'),
    ('s3', 'S', 0, 7, 'Kiểm tra họ tên, email, SĐT, mật khẩu, vai trò'),
    ('d2', 'S', 0, 8, 'D'),
    ('s4', 'S', 1, 8, 'Báo lỗi, vd "Số điện thoại đã được sử dụng"'),
    ('s5', 'S', 0, 9, 'Lưu nhân viên, "Đã nghỉ" thì khóa đăng nhập'),
    ('s6', 'S', 0, 10, 'Báo "Đã thêm nhân viên" / "Đã lưu thông tin nhân viên"'),
    ('en', 'S', 0, 11, 'END'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 'u2'), ('u2', 's2'), ('s2', 'd1', '', DOWN_L),
    ('d1', 'u3', 'Thêm / Sửa', D), ('d1', 'u4', 'Cho nghỉ', R), ('u4', 's7'), ('s7', 'x1'),
    ('u3', 's3', '', UB), ('s3', 'd2'), ('d2', 's5', 'Hợp lệ', D), ('d2', 's4', 'Không hợp lệ', R), ('s4', 'u3', '', {'loop': 1080}),
    ('s5', 's6'), ('s6', 'en')])

# ---------- UC014 Báo cáo và thống kê ----------
build('act_bao_cao_thong_ke', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Quản lý chọn "Báo cáo"'),
    ('s1', 'S', 0, 2, 'Chọn sẵn "7 ngày qua", gửi từ ngày – đến ngày'),
    ('s2', 'S', 0, 3, 'Kiểm tra ngày kết thúc không trước ngày bắt đầu'),
    ('d1', 'S', 0, 4, 'D'),
    ('s3', 'S', 1, 4, 'Báo "Ngày kết thúc phải sau hoặc bằng ngày bắt đầu"'),
    ('x1', 'S', 1, 5, 'END'),
    ('s4', 'S', 0, 5, 'Lấy đơn có mốc ngày trong khoảng, đếm theo trạng thái'),
    ('s5', 'S', 0, 6, 'Tính doanh thu từ thanh toán thành công trong khoảng'),
    ('s6', 'S', 0, 7, 'Đếm khách có đơn, dịch vụ dùng nhiều, lượt shipper'),
    ('s7', 'S', 0, 8, 'Hiển thị 4 ô số liệu và các khung báo cáo'),
    ('d2', 'U', 0, 9, 'D'),
    ('en', 'U', 1, 9, 'END'),
    ('u2', 'U', 0, 10, 'Chọn "Hôm nay", "30 ngày qua" hoặc "Tháng này"'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 's2'), ('s2', 'd1'),
    ('d1', 's4', 'Hợp lệ', D), ('d1', 's3', 'Không hợp lệ', R), ('s3', 'x1'),
    ('s4', 's5'), ('s5', 's6'), ('s6', 's7'), ('s7', 'd2'),
    ('d2', 'u2', 'Đổi khoảng', D), ('d2', 'en', 'Xong', R),
    ('u2', 's2', '', {'style': 'exitX=0;exitY=0.5;entryX=0;entryY=0.5;', 'pts': [(35, 10), (35, 3)]})])
print('xong')
