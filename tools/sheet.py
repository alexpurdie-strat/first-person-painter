# Lays pictures out on one sheet: python3 tools/sheet.py out.jpg columns width picture ...
import sys; from PIL import Image; out, c, w, *f = sys.argv[1:]; c, w = int(c), int(w); I = [Image.open(p).convert('RGB') for p in f]; I = [i.resize((w, round(i.height * w / i.width)), Image.LANCZOS) for i in I]; rows = [I[k:k + c] for k in range(0, len(I), c)]; S = Image.new('RGB', (w * c, sum(max(i.height for i in r) for r in rows)), '#f6f1e6'); y = 0
for r in rows:
    for n, i in enumerate(r): S.paste(i, (n * w, y))
    y += max(i.height for i in r)
S.save(out, quality=86)
