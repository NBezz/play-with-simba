# The rendered sprites (out/*.png, 1024 px = 4.8 world units) to the game's size: 100 px for each world unit, as WebP,
# with their anchors (where the middle of the square sits in the picture) for src/city-sprites.js.
import json, sys
from PIL import Image
SRC, DST, MODULE = sys.argv[1], sys.argv[2], sys.argv[3]; names = sys.argv[4:]
meta = json.load(open(f'{SRC}/meta.json')); k = 100 / (1024 / 4.8); out = {}; total = 0
for n in names:
    im = Image.open(f'{SRC}/{n}.png'); m = meta[n]
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    p = f'{DST}/city-{n}.webp'; im.save(p, 'WEBP', quality=84, method=6, alpha_quality=90)
    import os; total += os.path.getsize(p)
    out[n] = [im.width, im.height, round(m['ax'] * k, 1), round(m['ay'] * k, 1)]
print('bytes', total, file=sys.stderr)
# the index the game imports
if MODULE:
    lines = ['// «Город на доске»: the pictures of the houses, rendered from KayKit City Builder Bits (Kay Lousberg, CC0) by',
             '// scripts/city-render (an Ashdod palette, solar water heaters on the roofs, windows that light up). Written by',
             '// scripts/city-render/export.py; each entry: [address, width, height, x, y of the middle of the square in the',
             '// picture], 100 px for each unit of the models (a square is 2 units).']
    var = lambda n: n.replace('house-', 'h').replace('-', '_')
    for n in sorted(out): lines.append(f"import {var(n)} from './art/city/city-{n}.webp?url';")
    lines.append('export const SPRITES = {')
    for n in sorted(out): lines.append(f"  '{n}': [{var(n)}, {', '.join(str(x) for x in out[n])}],")
    lines.append('};')
    open(MODULE, 'w').write('\n'.join(lines) + '\n')
