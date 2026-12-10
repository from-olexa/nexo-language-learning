"""Contact sheet of crops for a visual check. Usage: python sheet.py <img dir> <out.png>"""
import fitz, glob, os, sys
fs = sorted(glob.glob(os.path.join(sys.argv[1], '*.jpg'))); cols = 6; W, H = 260, 220
doc = fitz.open(); pg = doc.new_page(width=cols * W, height=max(1, (len(fs) + cols - 1) // cols) * H)
for k, f in enumerate(fs):
    x, y = (k % cols) * W, (k // cols) * H
    pg.insert_image(fitz.Rect(x + 4, y + 18, x + W - 4, y + H - 4), filename=f, keep_proportion=True)
    pg.insert_text((x + 4, y + 13), os.path.basename(f)[:-4], fontsize=11, color=(1, 0, 0))
pg.get_pixmap().save(sys.argv[2])
