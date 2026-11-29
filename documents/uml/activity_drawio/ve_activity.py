# Vẽ sơ đồ hoạt động kiểu "Người dùng | Hệ thống" (theo mẫu nhóm gửi) ra file .drawio
# Dùng: python3 ve_activity.py  -> tạo các file act_*.drawio cạnh file này
import html, os
FILL = 'fillColor=#87CEFA;strokeColor=#333333;'
BOX = 'rounded=1;arcSize=20;whiteSpace=wrap;html=1;fontFamily=Arial;fontSize=12;' + FILL
DIA = 'rhombus;whiteSpace=wrap;html=1;' + FILL
EDGE = 'edgeStyle=orthogonalEdgeStyle;rounded=0;html=1;strokeWidth=1;endArrow=classic;endFill=1;fontFamily=Arial;fontSize=11;labelBackgroundColor=#FFFFFF;'
X = {('U', 0): 150, ('U', 1): 345, ('S', 0): 640, ('S', 1): 905}   # tâm cột: làn, cột chính / cột phụ
W = {('U', 0): 200, ('U', 1): 170, ('S', 0): 260, ('S', 1): 200}
TOP, STEP = 90, 78

def build(name, nodes, edges):
    cells, pos = [], {}
    last = max(n[3] for n in nodes)
    H = TOP + last * STEP + 50
    cells.append(f'<mxCell id="frame" parent="1" style="rounded=0;whiteSpace=wrap;html=1;strokeWidth=2;fillColor=none;" value="" vertex="1"><mxGeometry x="20" y="20" width="1080" height="{H}" as="geometry"/></mxCell>')
    cells.append('<mxCell id="hU" parent="1" style="rounded=0;whiteSpace=wrap;html=1;fontStyle=1;fontSize=14;fontFamily=Arial;" value="Người dùng" vertex="1"><mxGeometry x="20" y="20" width="420" height="40" as="geometry"/></mxCell>')
    cells.append('<mxCell id="hS" parent="1" style="rounded=0;whiteSpace=wrap;html=1;fontStyle=1;fontSize=14;fontFamily=Arial;" value="Hệ thống" vertex="1"><mxGeometry x="440" y="20" width="660" height="40" as="geometry"/></mxCell>')
    cells.append(f'<mxCell id="div" parent="1" style="endArrow=none;html=1;strokeWidth=2;" edge="1"><mxGeometry relative="1" as="geometry"><mxPoint x="440" y="60" as="sourcePoint"/><mxPoint x="440" y="{20 + H}" as="targetPoint"/></mxGeometry></mxCell>')
    for nid, lane, col, row, text in nodes:
        cx, y = X[(lane, col)], TOP + row * STEP
        if text == 'START':
            w, h, st = 22, 22, 'ellipse;html=1;fillColor=#000000;strokeColor=#000000;'
        elif text == 'END':
            w, h, st = 30, 30, 'ellipse;html=1;strokeWidth=2;fillColor=#FFFFFF;strokeColor=#000000;'
        elif text == 'D':
            w, h, st = 40, 40, DIA
        else:
            w, h, st = W[(lane, col)], 54, BOX
        x, yy = cx - w / 2, y + (54 - h) / 2
        pos[nid] = (x, yy, w, h)
        v = '' if text in ('START', 'END', 'D') else html.escape(text).replace('\n', '&#xa;')
        cells.append(f'<mxCell id="{nid}" parent="1" style="{st}" value="{v}" vertex="1"><mxGeometry x="{x:.0f}" y="{yy:.0f}" width="{w}" height="{h}" as="geometry"/></mxCell>')
        if text == 'END':
            cells.append(f'<mxCell id="{nid}_in" parent="1" style="ellipse;html=1;fillColor=#000000;strokeColor=#000000;" value="" vertex="1"><mxGeometry x="{x + 6:.0f}" y="{yy + 6:.0f}" width="18" height="18" as="geometry"/></mxCell>')
    for i, e in enumerate(edges):
        s, t = e[0], e[1]; label = e[2] if len(e) > 2 else ''; opt = e[3] if len(e) > 3 else {}
        st = EDGE + opt.get('style', '')
        pts = ''
        if 'loop' in opt:   # vòng ngược lên: chạy ra mép phải rồi vào cạnh phải của ô đích
            lx = opt['loop']; sx, sy, sw, sh = pos[s]; tx, ty, tw, th = pos[t]
            st += 'exitX=1;exitY=0.5;entryX=1;entryY=0.3;'
            pts = f'<Array as="points"><mxPoint x="{lx}" y="{sy + sh / 2:.0f}"/><mxPoint x="{lx}" y="{ty + th * 0.3:.0f}"/></Array>'
        cells.append(f'<mxCell id="e{i}" parent="1" source="{s}" target="{t}" style="{st}" value="{html.escape(label)}" edge="1"><mxGeometry relative="1" as="geometry">{pts}</mxGeometry></mxCell>')
    xml = ('<mxfile host="app.diagrams.net"><diagram name="' + name + '"><mxGraphModel dx="1400" dy="1200" grid="1" gridSize="10" '
           'guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1120" pageHeight="' + str(H + 60) + '" math="0" shadow="0">'
           '<root><mxCell id="0"/><mxCell id="1" parent="0"/>' + ''.join(cells) + '</root></mxGraphModel></diagram></mxfile>')
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), name + '.drawio'), 'w', encoding='utf8').write(xml)

R = {'style': 'exitX=1;exitY=0.5;'}           # đi ra cạnh phải
D = {'style': 'exitX=0.5;exitY=1;'}           # đi ra cạnh dưới
BR = {'style': 'exitX=0.5;exitY=1;entryX=1;entryY=0.5;'}   # cột phụ nhập về cột chính: ra đáy, vào cạnh phải
BL = {'style': 'exitX=0.5;exitY=1;entryX=0;entryY=0.5;'}   # ra đáy, vào cạnh trái ô bên phải
BT = {'style': 'exitX=0.5;exitY=1;entryX=0.5;entryY=0;'}   # ra đáy, vào đỉnh

# ---------- UC001 Tạo đơn tại quầy ----------
build('act_tao_don_tai_quay', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Nhân viên chọn "Tạo đơn tại quầy"'),
    ('s1', 'S', 0, 2, 'Hệ thống hiển thị dịch vụ đang hoạt động và khung đơn'),
    ('u2', 'U', 0, 3, 'Chọn dịch vụ, nhập số kg / số món'),
    ('s2', 'S', 0, 4, 'Tính thành tiền và tạm tính'),
    ('u3', 'U', 0, 5, 'Nhập SĐT hoặc tên khách, bấm "Tìm"'),
    ('s3', 'S', 0, 6, 'Tìm khách có tài khoản'),
    ('d1', 'S', 0, 7, 'D'),
    ('u4', 'U', 0, 8, 'Chọn khách trong danh sách'),
    ('u5', 'U', 1, 8, 'Nhập tên khách mới'),
    ('u6', 'U', 0, 9, 'Ghi chú tình trạng, chọn khuyến mãi, bấm "Tạo đơn"'),
    ('s4', 'S', 0, 10, 'Hệ thống kiểm tra dịch vụ và thông tin khách'),
    ('d2', 'S', 0, 11, 'D'),
    ('s5', 'S', 1, 11, 'Báo "Chưa chọn dịch vụ nào" hoặc thiếu tên / SĐT'),
    ('s6', 'S', 0, 12, 'Lưu đơn "Đang kiểm đồ" và chi tiết đơn'),
    ('s7', 'S', 0, 13, 'Trừ khuyến mãi nếu đủ số kg tối thiểu'),
    ('s8', 'S', 0, 14, 'Ghi nhật ký đơn, hiển thị "Đã tiếp nhận đơn"'),
    ('u7', 'U', 0, 15, 'In phiếu biên nhận cho khách'),
    ('en', 'U', 0, 16, 'END'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 'u2'), ('u2', 's2'), ('s2', 'u3'), ('u3', 's3'), ('s3', 'd1'),
    ('d1', 'u4', 'Tìm thấy'), ('d1', 'u5', 'Không thấy', R), ('u4', 'u6'), ('u5', 'u6', '', {'style': 'exitX=0.5;exitY=1;entryX=0.85;entryY=0;'}), ('u6', 's4'), ('s4', 'd2'),
    ('d2', 's6', 'Hợp lệ', D), ('d2', 's5', 'Không hợp lệ', R), ('s5', 'u6', '', {'loop': 1080}),
    ('s6', 's7'), ('s7', 's8'), ('s8', 'u7'), ('u7', 'en')])

# ---------- UC002 Lấy hàng và giao hàng ----------
build('act_lay_giao_hang', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Nhân viên giao nhận chọn "Việc giao nhận"'),
    ('s1', 'S', 0, 2, 'Hệ thống hiển thị các lượt lấy / giao được phân công'),
    ('u2', 'U', 0, 3, 'Bấm "Bắt đầu đi" ở một lượt'),
    ('s2', 'S', 0, 4, 'Kiểm tra lượt của mình và đơn còn hiệu lực'),
    ('d1', 'S', 0, 5, 'D'),
    ('s3', 'S', 1, 5, 'Báo "Đơn ... đã bị hủy, không cần lấy/giao nữa"'),
    ('s4', 'S', 0, 6, 'Chuyển lượt sang "Đang đi"'),
    ('u3', 'U', 0, 7, 'Tới nhà khách'),
    ('d2', 'U', 0, 8, 'D'),
    ('u4', 'U', 0, 9, 'Bấm "Lấy thành công" hoặc "Giao thành công"'),
    ('u5', 'U', 1, 9, 'Bấm "Không gặp", chọn lý do'),
    ('s5', 'S', 0, 10, 'Cập nhật đơn: lấy xong → "Đang kiểm đồ"; giao xong → "Hoàn tất" / "Chờ thu tiền"'),
    ('s6', 'S', 1, 10, 'Chuyển lượt sang "Thất bại"'),
    ('s7', 'S', 0, 11, 'Ghi nhật ký đơn'),
    ('s8', 'S', 0, 12, 'Thông báo kết quả, chuyển lượt sang tab "Lịch sử"'),
    ('en', 'S', 0, 13, 'END'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 'u2'), ('u2', 's2'), ('s2', 'd1'),
    ('d1', 's4', 'Hợp lệ', D), ('d1', 's3', 'Không hợp lệ', R), ('s3', 's1', '', {'loop': 1080}),
    ('s4', 'u3'), ('u3', 'd2'), ('d2', 'u4', 'Gặp khách', D), ('d2', 'u5', 'Không gặp', R),
    ('u4', 's5', '', BL), ('u5', 's6', '', BT), ('s5', 's7'), ('s6', 's7', '', BR), ('s7', 's8'), ('s8', 'en')])

# ---------- UC003 Quản lý loại dịch vụ và bảng giá ----------
build('act_quan_ly_dich_vu', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Quản lý chọn "Dịch vụ"'),
    ('s1', 'S', 0, 2, 'Hệ thống hiển thị danh mục và bảng giá dịch vụ'),
    ('u2', 'U', 0, 3, 'Bấm "Thêm dịch vụ" hoặc "Sửa"'),
    ('s2', 'S', 0, 4, 'Hiển thị form thông tin dịch vụ'),
    ('u3', 'U', 0, 5, 'Nhập tên, danh mục, giá, đơn vị, mô tả, ảnh; bấm "Lưu"'),
    ('s3', 'S', 0, 6, 'Kiểm tra thông tin nhập vào'),
    ('d1', 'S', 0, 7, 'D'),
    ('s4', 'S', 1, 7, 'Báo lỗi: thiếu tên, giá <= 0 hoặc "Đã có dịch vụ tên ..."'),
    ('s5', 'S', 0, 8, 'Lưu dịch vụ vào cơ sở dữ liệu'),
    ('s6', 'S', 0, 9, 'Thông báo "Đã lưu", tải lại bảng giá'),
    ('en', 'S', 0, 10, 'END'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 'u2'), ('u2', 's2'), ('s2', 'u3'), ('u3', 's3'), ('s3', 'd1'),
    ('d1', 's5', 'Hợp lệ', D), ('d1', 's4', 'Không hợp lệ', R), ('s4', 'u3', '', {'loop': 1080}),
    ('s5', 's6'), ('s6', 'en')])

# ---------- UC004 Phân công giao nhận ----------
build('act_phan_cong_giao_nhan', [
    ('st', 'U', 0, 0, 'START'),
    ('u1', 'U', 0, 1, 'Nhân viên chọn "Giao nhận"'),
    ('s1', 'S', 0, 2, 'Hệ thống hiển thị lượt chưa phân công theo phường'),
    ('u2', 'U', 0, 3, 'Tick lượt, chọn shipper và buổi đi, bấm "Phân công"'),
    ('s2', 'S', 0, 4, 'Kiểm tra từng lượt đã chọn'),
    ('d1', 'S', 0, 5, 'D'),
    ('s3', 'S', 1, 5, 'Báo lỗi, vd "Đơn ... đã giao hụt 2 lần, khách tự tới quầy lấy"'),
    ('s4', 'S', 0, 6, 'Tạo lượt "Đã phân công" gắn shipper, ngày, buổi'),
    ('s5', 'S', 0, 7, 'Ghi nhật ký đơn'),
    ('s6', 'S', 0, 8, 'Thông báo "Đã phân công N lượt cho ..."'),
    ('en', 'S', 0, 9, 'END'),
], [('st', 'u1'), ('u1', 's1'), ('s1', 'u2'), ('u2', 's2'), ('s2', 'd1'),
    ('d1', 's4', 'Hợp lệ', D), ('d1', 's3', 'Không hợp lệ', R), ('s3', 's1', '', {'loop': 1080}),
    ('s4', 's5'), ('s5', 's6'), ('s6', 'en')])
print('xong')
