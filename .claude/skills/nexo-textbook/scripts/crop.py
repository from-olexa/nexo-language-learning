"""Crop exercise pictures. spec.json: {"name": ["sb"|"wb", book_page, x0, y0, x1, y1]} in page fractions 0-1.
Usage: python crop.py <book.json> <spec.json> <out dir>"""
import fitz, json, os, sys
cfg = json.load(open(sys.argv[1])); spec = json.load(open(sys.argv[2])); out = sys.argv[3]
os.makedirs(out, exist_ok=True)
docs = {k: fitz.open(cfg[k]['pdf']) for k in ('sb', 'wb') if k in cfg}
for name, (book, page, x0, y0, x1, y1) in spec.items():
    p = docs[book][page - 1 + cfg[book].get('page_offset', 0)]; r = p.rect
    p.get_pixmap(matrix=fitz.Matrix(2, 2), clip=fitz.Rect(r.width * x0, r.height * y0, r.width * x1, r.height * y1)).save(f"{out}/{name}.jpg", jpg_quality=72)
print(len(spec), 'crops ->', out)
