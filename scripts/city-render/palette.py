# The colours for the city's pictures, made from KayKit's own palette texture (art/kaykit/citybits_texture.png):
# an Ashdod palette (white, sand, peach, mint and pale sea walls instead of New York brick), a second one with the
# walls swapped for variety, and the glow map that lights the window glass at night or in a happy house.
# The texture is a grid of 8 × 4 colour strips, 128 × 256 px each; a cell is (row, column).
from PIL import Image, ImageDraw
import os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'tex'); os.makedirs(OUT, exist_ok=True)
im = Image.open(os.path.join(HERE, '../../art/kaykit/citybits_texture.png')).convert('RGBA'); px = im.load()
def paint(cell, top, bottom):
    r0, c0 = cell
    for y in range(256):
        t = y / 255; col = tuple(round(a + (b - a) * t) for a, b in zip(top, bottom))
        for x in range(c0 * 128, c0 * 128 + 128): px[x, r0 * 256 + y] = col + (px[x, r0 * 256 + y][3],)
paint((2, 7), (250, 246, 238), (226, 214, 196))   # red walls → warm white
paint((1, 2), (246, 236, 214), (214, 196, 166))   # blue-grey walls → sand
paint((2, 3), (196, 236, 232), (126, 196, 196))   # dark green walls → pale sea
paint((1, 3), (255, 236, 214), (238, 196, 160))   # gold walls → peach
paint((0, 6), (240, 226, 212), (206, 184, 160))   # brick → light stone
paint((1, 4), (252, 240, 236), (226, 206, 198))   # red → pale pink-white
paint((0, 7), (255, 214, 170), (235, 170, 120))   # orange → apricot
paint((0, 5), (250, 214, 196), (226, 170, 150))   # terracotta → pale coral
paint((2, 2), (206, 240, 214), (150, 206, 170))   # green → mint
im.save(os.path.join(OUT, 'citybits_ashdod.png'))
# the second palette: some walls trade colours
strip = lambda cell: [px[cell[1] * 128 + 5, cell[0] * 256 + y] for y in range(256)]
def put(cell, col):
    for y in range(256):
        for x in range(cell[1] * 128, cell[1] * 128 + 128): px[x, cell[0] * 256 + y] = col[y][:3] + (px[x, cell[0] * 256 + y][3],)
for a, b in [((1, 2), (1, 3)), ((2, 7), (0, 6)), ((2, 3), (0, 5))]:
    ca, cb = strip(a), strip(b); put(a, cb); put(b, ca)
im.save(os.path.join(OUT, 'citybits_ashdod2.png'))
# the window glass (cells (3, 0) and (3, 1)) glows warm; everything else stays dark
g = Image.new('RGB', (1024, 1024), 'black'); d = ImageDraw.Draw(g)
for r, c in [(3, 0), (3, 1)]: d.rectangle([c * 128, r * 256, c * 128 + 127, r * 256 + 255], fill=(255, 200, 110))
g.save(os.path.join(OUT, 'em_30.png'))
print('palettes in', OUT)
