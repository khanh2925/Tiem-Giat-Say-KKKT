# Ghép đặc tả use case (dac_ta/UCxxx.json) + sơ đồ (act_*.png, seq_*.png) vào mục 3.2 của báo cáo .docx.
# Dùng: python3 ghep_bao_cao.py <vào.docx> <ra.docx> [trang.json]
#   - Thay toàn bộ mục 3.2 (từ sau tiêu đề "Đặc tả các yêu cầu chức năng" tới trước "Sơ đồ lớp")
#     bằng các UC theo thứ tự mã, dựng bảng theo đúng mẫu bảng UC001 đang có trong báo cáo.
#   - Đánh lại số "Bảng 3.x", "Hình 3.x" (kể cả các hình sau mục 3.2) và dựng lại 2 danh mục hình / bảng.
#   - trang.json (tuỳ chọn): {"Hình 3.2": 16, ...} số trang in trong danh mục; thiếu thì để trống.
import json, re, sys, zipfile, struct, glob, os
from xml.sax.saxutils import escape

UML = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = sys.argv[1], sys.argv[2]
PAGES = json.load(open(sys.argv[3], encoding='utf-8')) if len(sys.argv) > 3 else {}
NOT_SPEC = ('Các use case Đăng nhập, Đăng xuất, Tra cứu (chung), Quản lý phương thức thanh toán và Chat với trợ lý AI '
            'là chức năng dùng chung hoặc đơn giản nên không đặc tả chi tiết; phạm vi tra cứu của từng tác nhân '
            'đã nêu trong phần ghi chú dưới Hình 3.1.')
W_MAX, H_MAX = 5928687, 8280000          # khung ảnh tối đa: rộng 16,5 cm, cao 23 cm

z = zipfile.ZipFile(SRC)
files = {n: z.read(n) for n in z.namelist()}
x = files['word/document.xml'].decode('utf-8')
rels = files['word/_rels/document.xml.rels'].decode('utf-8')

def txt(b): return ''.join(re.findall(r'<w:t(?: [^>]*)?>([^<]*)</w:t>', b))
def clean(b):   # bỏ bookmark, paraId, rsid để khối nhân bản không trùng id và các mẫu <w:r> khớp được
    b = re.sub(r'<w:bookmarkStart [^>]*/>|<w:bookmarkEnd [^>]*/>', '', b)
    return re.sub(r' w14:(paraId|textId)="[^"]*"| w:rsid\w*="[^"]*"', '', b)
def set_texts(b, texts):   # thay lần lượt nội dung các <w:t>
    it = iter(texts)
    return re.sub(r'(<w:t(?: [^>]*)?>)[^<]*(</w:t>)', lambda m: m.group(1) + escape(next(it)) + m.group(2), b)
def fill_cell(row, side, text):   # điền chữ vào ô trái (0) hoặc phải (1) của dòng bước
    cells = re.findall(r'<w:tc>.*?</w:tc>', row, flags=re.S)
    run = ('<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman" '
           'w:hAnsi="Times New Roman"/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr><w:t xml:space="preserve">'
           + escape(text) + '</w:t></w:r>')
    out = []
    for i, c in enumerate(cells):
        c = re.sub(r'<w:r>(?:(?!</w:r>).)*</w:r>', '', c, flags=re.S)   # xoá mọi run cũ
        if i == side: c = c.replace('</w:p>', run + '</w:p>', 1)
        out.append(c)
    head = row[:row.find('<w:tc>')]
    return head + ''.join(out) + '</w:tr>'

# ---------- 1. Tìm mục 3.2 trong thân bài ----------
def para_iter(s):
    for m in re.finditer(r'<w:tbl>.*?</w:tbl>|<w:p[ >].*?</w:p>', s, flags=re.S):
        yield m
body_start = x.find('<w:body>')
blocks = list(para_iter(x[body_start:]))
def heading(m, lvl): return f'<w:pStyle w:val="Heading{lvl}"/>' in m.group(0)
i_spec = [i for i, m in enumerate(blocks) if heading(m, 2) and txt(m.group(0)).strip().startswith('Đặc tả các yêu cầu chức năng')][-1]
i_end = [i for i, m in enumerate(blocks) if i > i_spec and heading(m, 2)][0]
sec = [m.group(0) for m in blocks[i_spec + 1:i_end]]
start, end = body_start + blocks[i_spec + 1].start(), body_start + blocks[i_end].start()

# Mẫu lấy từ UC đầu tiên đang có trong báo cáo
k = next(i for i, b in enumerate(sec) if '<w:pStyle w:val="Heading3"/>' in b)
T_H3, T_H4 = clean(sec[k]), clean(sec[k + 1])
tbl = sec[k + 2]
T_TBLHEAD = clean(tbl[:tbl.find('<w:tr')])
rows = [clean(r) for r in re.findall(r'<w:tr[ >].*?</w:tr>', tbl, flags=re.S)]
R_FIELD, R_MAIN, R_COLS, R_STEP, R_ALT = rows[0], rows[6], rows[7], rows[8], rows[18]
T_CAP, T_BIEUDO, T_H5, T_IMG = clean(sec[k + 3]), clean(sec[k + 4]), clean(sec[k + 5]), clean(sec[k + 6])
def keep_next(p):   # tiêu đề luôn dính với khối ngay sau (không bị bỏ lại cuối trang)
    p = re.sub(r'<w:keepNext[^>]*/>', '', p)
    return p.replace('<w:pPr>', '<w:pPr><w:keepNext w:val="1"/>', 1)
T_H3, T_H4, T_BIEUDO, T_H5 = keep_next(T_H3), keep_next(T_H4), keep_next(T_BIEUDO), keep_next(T_H5)
body_para = clean(next(m.group(0) for m in blocks if '<w:jc w:val="both"/>' in m.group(0) and txt(m.group(0)).startswith('–')))

def para_text(tpl, text): return set_texts(tpl, [text] + [''] * (len(re.findall(r'<w:t[ >]', tpl)) - 1))
def bookmark(p, name, bid):
    return re.sub(r'(<w:pPr>.*?</w:pPr>)', lambda m: m.group(1) + f'<w:bookmarkStart w:colFirst="0" w:colLast="0" w:name="{name}" w:id="{bid}"/><w:bookmarkEnd w:id="{bid}"/>', p, count=1, flags=re.S)

def png_size(path):
    with open(path, 'rb') as f: d = f.read(24)
    return struct.unpack('>II', d[16:24])

rid_n, pic_n, bm_n = [0], [30000], [9000]
def image_para(path):
    rid_n[0] += 1; pic_n[0] += 1
    rid, name = f'rIdUC{rid_n[0]}', 'uc_' + os.path.basename(path)
    # Thu ảnh về rộng tối đa 1600px (in 16,5 cm vẫn nét) cho file Word nhẹ
    import subprocess, tempfile
    small = os.path.join(tempfile.gettempdir(), name)
    try:   # có Pillow: thu nhỏ + đưa về bảng 64 màu (sơ đồ ít màu nên không mất nét, nhẹ hơn nhiều lần)
        from PIL import Image
        im = Image.open(path).convert('RGB'); im.thumbnail((1600, 10000))
        im.quantize(colors=64, method=Image.Quantize.MEDIANCUT).save(small, optimize=True)
    except ImportError:
        subprocess.run(['sips', '-Z', '1600', path, '--out', small], capture_output=True)
    files['word/media/' + name] = open(small if os.path.exists(small) else path, 'rb').read()
    global rels
    rels = rels.replace('</Relationships>', f'<Relationship Id="{rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/{name}"/></Relationships>')
    w, h = png_size(path)
    cx, cy = W_MAX, int(W_MAX * h / w)
    if cy > H_MAX: cx, cy = int(H_MAX * w / h), H_MAX
    p = re.sub(r'r:embed="[^"]+"', f'r:embed="{rid}"', T_IMG)
    p = re.sub(r'<wp:extent cx="\d+" cy="\d+"/>', f'<wp:extent cx="{cx}" cy="{cy}"/>', p)
    p = re.sub(r'<a:ext cx="\d+" cy="\d+"/>', f'<a:ext cx="{cx}" cy="{cy}"/>', p)
    p = re.sub(r'<wp:docPr id="\d+" name="[^"]*"', f'<wp:docPr id="{pic_n[0]}" name="{name}"', p)
    p = re.sub(r'(<pic:cNvPr id="\d+" name=")[^"]*"', lambda m: m.group(1) + name + '"', p)
    return p.replace('<w:jc w:val="both"/>', '<w:jc w:val="center"/>')

# ---------- 2. Dựng lại mục 3.2 ----------
specs = sorted((json.load(open(f, encoding='utf-8')) for f in glob.glob(os.path.join(UML, 'dac_ta', 'UC*.json'))), key=lambda d: d['code'])
figs, tabs = [], []        # (số, chữ, bookmark) cho 2 danh mục
fig_no = 2                 # Hình 3.1 là sơ đồ use case tổng quát
out = [para_text(body_para, NOT_SPEC)]
for n, d in enumerate(specs, 1):
    title = f"{d['code']}_{d['name']}"
    out.append(para_text(T_H3, title))
    out.append(para_text(T_H4, f"Mô tả use case {d['code']}"))
    fields = [('Tên use case:', d['name']), ('Mô tả sơ lược:', d['moTa']), ('Actor chính:', d['actorChinh']),
              ('Actor phụ:', d['actorPhu']), ('Tiền điều kiện (Pre-condition):', d['tienDieuKien']),
              ('Hậu điều kiện (Post-condition):', d['hauDieuKien'])]
    trs = [set_texts(R_FIELD, ['− ', lab, ' ' + val]) for lab, val in fields]
    trs.append(R_MAIN)
    trs.append(set_texts(R_COLS, [d['cotActor'], 'Hệ thống']))
    trs += [fill_cell(R_STEP, 0 if s['ben'] == 'A' else 1, s['text']) for s in d['luongChinh']]
    if d.get('luongThayThe'):
        trs.append(R_ALT)
        trs += [fill_cell(R_STEP, 0 if s['ben'] == 'A' else 1, s['text']) for s in d['luongThayThe']]
    out.append(T_TBLHEAD + ''.join(trs) + '</w:tbl>')
    cap = f"Bảng 3.{n} Đặc tả Use case {d['code']} – {d['name']}"
    bm_n[0] += 1; bm = f'_uc_bang_{n}'; tabs.append((cap, bm))
    out.append(bookmark(para_text(T_CAP, cap), bm, bm_n[0]))
    out.append(para_text(T_BIEUDO, 'Biểu đồ'))
    for kind, folder, key in (('Activity', 'activity_drawio', 'activity'), ('Sequence', 'sequence_vp', 'sequence')):
        out.append(para_text(T_H5, f'Sơ đồ {kind}'))
        out.append(image_para(os.path.join(UML, folder, d[key] + '.png')))
        cap = f"Hình 3.{fig_no} Sơ đồ {kind} Use case {d['code']} – {d['name']}"
        bm_n[0] += 1; bm = f'_uc_hinh_{fig_no}'; figs.append((cap, bm))
        out.append(bookmark(para_text(T_CAP, cap), bm, bm_n[0]))
        fig_no += 1
x = x[:start] + ''.join(out) + x[end:]

# ---------- 3. Đánh lại số các hình sau mục 3.2 ----------
tail_start = x.find(''.join(out)) + len(''.join(out))
tail = x[tail_start:]
old = sorted({int(m) for m in re.findall(r'Hình 3\.(\d+) ', tail)})
remap = {o: fig_no + i for i, o in enumerate(old)}
tail = re.sub(r'Hình 3\.(\d+)( )', lambda m: f'Hình 3.{remap.get(int(m.group(1)), int(m.group(1)))}{m.group(2)}', tail)
x = x[:tail_start] + tail
# ---------- 4. Dựng lại 2 danh mục (các dòng "Hình 3.x" / "Bảng 3.x") ----------
def page_of(cap): return str(PAGES.get(re.match(r'(Hình|Bảng) 3\.\d+', cap).group(0), ''))
def rebuild_list(x, prefix, entries):
    head = x[:x.rfind('Đặc tả các yêu cầu chức năng')]   # tiêu đề trong thân bài (lần cuối), không phải dòng mục lục
    paras = [m for m in re.finditer(r'<w:p[ >](?:(?!</w:p>).)*</w:p>', head, flags=re.S)
             if '<w:hyperlink' in m.group(0) and re.match(re.escape(prefix) + r'\d', txt(m.group(0)))]
    if not paras: return x
    first, last = paras[0], paras[-1]
    tpl = clean(first.group(0))
    lead = re.search(r'<w:r><w:fldChar w:fldCharType="begin"/>.*?<w:fldChar w:fldCharType="separate"/></w:r>', tpl, flags=re.S)
    endrun = re.search(r'<w:r>(?:(?!</w:r>).)*<w:fldChar w:fldCharType="end"/></w:r>', clean(x[first.start():last.end()]), flags=re.S)
    if lead: tpl = tpl.replace(lead.group(0), '')
    tpl = re.sub(r'<w:r>(?:(?!</w:r>).)*<w:fldChar w:fldCharType="end"/></w:r>', '', tpl, flags=re.S)
    new = []
    for j, (cap, anchor) in enumerate(entries):
        q = re.sub(r'w:anchor="[^"]*"', f'w:anchor="{anchor}"', tpl)
        q = set_texts(q, [cap, page_of(cap)])
        if j == 0 and lead: q = q.replace('<w:hyperlink', lead.group(0) + '<w:hyperlink', 1)
        if j == len(entries) - 1 and endrun: q = q.replace('</w:p>', endrun.group(0) + '</w:p>')
        new.append(q)
    return x[:first.start()] + ''.join(new) + x[last.end():]

# Danh mục hình: giữ Hình 3.1 (use case tổng quát) + hình các UC + các hình sau mục 3.2 với số mới
first_fig = re.search(r'<w:hyperlink w:anchor="([^"]+)">(?:(?!</w:hyperlink>).)*?Hình 3\.1 ', x, flags=re.S)
h31 = next(t for t in re.findall(r'>(Hình 3\.1 [^<]*)<', x))
figs = [(h31, first_fig.group(1) if first_fig else '')] + figs
for m in re.finditer(r'<w:p[ >](?:(?!</w:p>).)*</w:p>', tail, flags=re.S):
    t = txt(m.group(0)).strip()
    if re.match(r'^Hình 3\.\d+ ', t):
        bm = re.search(r'<w:bookmarkStart [^>]*w:name="([^"]+)"', m.group(0))
        figs.append((t, bm.group(1) if bm else ''))
x = rebuild_list(x, 'Hình 3.', figs)
x = rebuild_list(x, 'Bảng 3.', tabs)

# Bỏ ảnh không còn dùng (sơ đồ cũ của mục 3.2) cho file nhẹ
used = set(re.findall(r'r:(?:embed|id|link)="([^"]+)"', x))
for m in re.finditer(r'<Relationship [^>]*/>', rels):
    r = m.group(0)
    if '/image"' in r and re.search(r'Id="([^"]+)"', r).group(1) not in used:
        files.pop('word/' + re.search(r'Target="([^"]+)"', r).group(1), None)
        rels = rels.replace(r, '')
files['word/document.xml'] = x.encode('utf-8')
files['word/_rels/document.xml.rels'] = rels.encode('utf-8')
with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED) as zo:
    for n, b in files.items(): zo.writestr(n, b)
print(f'{len(specs)} UC, {len(tabs)} bảng, {fig_no - 2} hình trong mục 3.2; các hình sau đánh lại từ Hình 3.{fig_no}')
