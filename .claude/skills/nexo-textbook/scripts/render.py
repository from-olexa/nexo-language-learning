"""Render PDF pages to PNG for reading.
Usage: python render.py <book.json> sb|wb <first> <last> <zoom> <out dir> [x0 y0 x1 y1]
(book page numbers; book.json maps them to PDF pages with "page_offset")"""
import fitz, json, os, sys
cfg = json.load(open(sys.argv[1])); which = sys.argv[2]
a, z, zoom, out = int(sys.argv[3]), int(sys.argv[4]), float(sys.argv[5]), sys.argv[6]
box = [float(v) for v in sys.argv[7:11]] or [0, 0, 1, 1]
src = cfg[which]; d = fitz.open(src['pdf']); off = src.get('page_offset', 0)
os.makedirs(out, exist_ok=True)
for i in range(a, z + 1):
    p = d[i - 1 + off]; r = p.rect
    p.get_pixmap(matrix=fitz.Matrix(zoom, zoom), clip=fitz.Rect(r.width * box[0], r.height * box[1], r.width * box[2], r.height * box[3])).save(f"{out}/{which}{i:03d}.png")
print('ok')
