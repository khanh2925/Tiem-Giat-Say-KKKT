# Thư viện vẽ sơ đồ hoạt động kiểu "Người dùng | Hệ thống" (tách từ ve_activity.py để mỗi file ve_*.py dùng chung)
# Dùng: from activity_kit import *  rồi gọi build(tên, nút, cạnh) -> tạo act_<tên>.drawio cạnh file này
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

