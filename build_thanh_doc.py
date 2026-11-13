"""Export the Thanh guide with excerpts from the current Java sources."""
from pathlib import Path
import argparse
import re
from docx import Document
from docx.shared import Cm, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

ROOT = Path(__file__).resolve().parent
JAVA = ROOT / 'Back-End/src/main/java/vn/edu/iuh/tiemgiatsaykkkt'
CONTENT = ROOT / 'documents/api-documentation/giai-thich-phan-thanh-user-tracking.md'
OUT = CONTENT.with_suffix('.docx')


def tag(parent, name, **attributes):
    element = OxmlElement('w:' + name)
    for key, value in attributes.items():
        element.set(qn('w:' + key), str(value))
    parent.append(element)
    return element


def excerpt(spec):
    filename, _, method = spec.partition('#')
    path = (JAVA / filename).resolve()
    if not path.is_relative_to(JAVA.resolve()):
        raise ValueError('Source outside Java root')
    source = path.read_text(encoding='utf-8')
    if not method:
        return source.strip()
    lines = source.splitlines()
    start = next(i for i, line in enumerate(lines)
                 if re.match(r'\s*(public|private|protected)\b', line)
                 and re.search(r'\b' + re.escape(method) + r'\s*\(', line))
    depth, opened, result = 0, False, []
    for line in lines[start:]:
        result.append(line[4:] if line.startswith('    ') else line)
        depth += line.count('{') - line.count('}')
        opened = opened or '{' in line
        if opened and depth == 0:
            return '\n'.join(result)
    raise ValueError('Unclosed method: ' + spec)


def inline(p, text):
    for token in re.split(r'(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))', text):
        if token.startswith('`') and token.endswith('`'):
            r = p.add_run(token[1:-1]); r.font.name = 'Consolas'; r.font.size = Pt(9)
        elif token.startswith('**') and token.endswith('**'):
            p.add_run(token[2:-2]).bold = True
        elif re.fullmatch(r'\[[^\]]+\]\([^)]+\)', token):
            p.add_run(token[1:token.index('](')])
        else:
            p.add_run(token)


def add_code(doc, code):
    for line in code.splitlines():
        doc.add_paragraph(line, 'Source Code')
    doc.add_paragraph().paragraph_format.space_after = Pt(0)


def add_table(doc, rows):
    n = len(rows[0])
    weights = {2: [.30, .70], 3: [.24, .29, .47]}.get(n, [1/n]*n)
    t = doc.add_table(rows=0, cols=n)
    t.autofit = False
    for col, width in zip(t.columns, weights):
        col.width = Cm(17 * width)
    borders = tag(t._tbl.tblPr, 'tblBorders')
    for side in ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']:
        tag(borders, side, val='single', sz=4, color='D9D9D9')
    for row_index, values in enumerate(rows):
        row = t.add_row()
        if row_index == 0:
            tag(row._tr.get_or_add_trPr(), 'tblHeader')
        tag(row._tr.get_or_add_trPr(), 'cantSplit')
        for i, value in enumerate(values):
            cell = row.cells[i]
            cell.width = Cm(17 * weights[i])
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            properties = cell._tc.get_or_add_tcPr()
            tag(properties, 'shd', fill='E7EEF5' if row_index == 0 else ('F5F7F9' if row_index % 2 == 0 else 'FFFFFF'))
            margins = tag(properties, 'tcMar')
            for side in ['top', 'bottom', 'left', 'right']:
                tag(margins, side, w=85, type='dxa')
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.line_spacing = 1.05
            inline(p, value)
            for run in p.runs:
                run.font.size = Pt(9)
                if row_index == 0:
                    run.bold = True
    doc.add_paragraph().paragraph_format.space_after = Pt(0)


def build(output):
    doc = Document()
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Cm(21), Cm(29.7)
    sec.top_margin = sec.bottom_margin = Cm(1.8)
    sec.left_margin = sec.right_margin = Cm(2)
    sec.footer_distance = Cm(.8)
    for name, size in [('Normal', 10.5), ('Title', 22), ('Heading 1', 15), ('Heading 2', 12), ('Heading 3', 11)]:
        st = doc.styles[name]
        st.font.name = 'Arial'; st.font.size = Pt(size); st.font.color.rgb = RGBColor(0, 0, 0)
        st.paragraph_format.space_after = Pt(6)
        st.paragraph_format.line_spacing = 1.12
        st.paragraph_format.widow_control = True
        if name != 'Normal':
            st.font.bold = True
            st.paragraph_format.keep_with_next = True
            st.paragraph_format.space_before = Pt(12)
    st = doc.styles.add_style('Source Code', 1)
    st.font.name = 'Consolas'; st.font.size = Pt(8)
    st.paragraph_format.space_after = Pt(0)
    st.paragraph_format.line_spacing = 1.0
    st.paragraph_format.left_indent = Cm(.15)
    st.paragraph_format.widow_control = False
    footer = sec.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    footer.add_run('KKKT  |  User Tracking  |  ').font.size = Pt(8)
    tag(footer._p, 'fldSimple', instr='PAGE')
    lines = CONTENT.read_text(encoding='utf-8-sig').splitlines()
    i = 0
    while i < len(lines):
        line = lines[i].strip()
        if not line:
            i += 1; continue
        if line.startswith('{{source:') and line.endswith('}}'):
            spec = line[len('{{source:'):-2]
            p = doc.add_paragraph('Mã nguồn hiện tại  ' + spec)
            p.paragraph_format.keep_with_next = True
            add_code(doc, excerpt(spec))
        elif line.startswith('```'):
            code = []; i += 1
            while i < len(lines) and not lines[i].strip().startswith('```'):
                code.append(lines[i]); i += 1
            add_code(doc, '\n'.join(code))
        elif line.startswith('#'):
            marks, text = line.split(' ', 1)
            p = doc.add_paragraph(text, 'Title' if len(marks) == 1 else 'Heading ' + str(min(len(marks)-1, 3)))
            if len(marks) == 1:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        elif line.startswith('|'):
            rows = []
            while i < len(lines) and lines[i].strip().startswith('|'):
                values = [x.strip() for x in lines[i].strip().strip('|').split('|')]
                if not all(re.fullmatch(r':?-+:?', v) for v in values):
                    rows.append(values)
                i += 1
            add_table(doc, rows); continue
        else:
            bullet = line.startswith('- ')
            p = doc.add_paragraph(style='List Bullet' if bullet else 'Normal')
            inline(p, line[2:] if bullet else line)
        i += 1
    doc.core_properties.title = 'Giải thích phần Thanh User Tracking và gợi ý dịch vụ'
    doc.core_properties.author = 'Tiệm Giặt Sấy KKKT'
    doc.core_properties.subject = 'Giải thích mã nguồn hiện tại và hướng dẫn thuyết trình'
    output = output.resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    try:
        doc.save(output)
    except PermissionError:
        output = output.with_name(output.stem + '-cap-nhat' + output.suffix)
        doc.save(output)
    print(output)
    print(f'Paragraphs: {len(doc.paragraphs)}; tables: {len(doc.tables)}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=OUT)
    build(parser.parse_args().output)
