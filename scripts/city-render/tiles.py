# The board's squares as pictures in the same light as the buildings: sand-coloured paving slabs on the light squares,
# lawn on the dark ones, by day and at night, two variants each. 200 × 160 px for a square of 100 × 80.
import os, random, sys
from PIL import Image, ImageDraw, ImageFilter
W, H = 200, 160
OUT = sys.argv[1] if len(sys.argv) > 1 else 'src/art/city'
PAL = {
  'd': {'pave': (246, 234, 210), 'grout': (214, 196, 160), 'lawn': (128, 196, 104), 'blade': (96, 168, 78), 'tip': (164, 218, 132), 'flower': [(255, 255, 255), (255, 214, 102), (255, 138, 160)]},
  'n': {'pave': (214, 204, 234), 'grout': (178, 164, 210), 'lawn': (74, 140, 96), 'blade': (56, 116, 80), 'tip': (104, 170, 122), 'flower': [(236, 230, 255), (255, 226, 150)]},
}
def light(img):   # warm light from the front left, as on the buildings
    g = Image.new('L', img.size); g.putdata([int(255 * (x / W + y / H) / 2) for y in range(H) for x in range(W)])
    return Image.composite(Image.blend(img, Image.new('RGB', img.size, (255, 255, 255)), .10), Image.blend(img, Image.new('RGB', img.size, (0, 0, 0)), .06), g.point(lambda v: 255 - v))
def noise(img, rnd, amp):
    px = img.load()
    for y in range(H):
        for x in range(W):
            n = rnd.randint(-amp, amp); r, g, b = px[x, y]; px[x, y] = (max(0, min(255, r + n)), max(0, min(255, g + n)), max(0, min(255, b + n)))
def pave(t, v):
    p = PAL[t]; rnd = random.Random(10 + v); im = Image.new('RGB', (W, H), p['grout']); d = ImageDraw.Draw(im)
    for (x0, y0) in [(0, 0), (100, 0), (0, 80), (100, 80)]:
        k = rnd.uniform(-6, 6); c = tuple(int(max(0, min(255, a + k))) for a in p['pave'])
        d.rounded_rectangle([x0 + 3, y0 + 3, x0 + 97, y0 + 77], 6, fill=c)
        d.line([x0 + 5, y0 + 76, x0 + 96, y0 + 76], fill=tuple(int(a * .92) for a in c), width=2)   # slab edge in shade
        d.line([x0 + 5, y0 + 4, x0 + 95, y0 + 4], fill=tuple(min(255, int(a * 1.04)) for a in c), width=2)
        if v and rnd.random() < .5: d.line([x0 + rnd.randint(20, 70), y0 + 10, x0 + rnd.randint(20, 80), y0 + 70], fill=tuple(int(a * .95) for a in c), width=1)
    noise(im, rnd, 5); return light(im)
def lawn(t, v):
    p = PAL[t]; rnd = random.Random(20 + v); im = Image.new('RGB', (W, H), p['lawn']); d = ImageDraw.Draw(im)
    for _ in range(26):   # soft patches
        x, y, r = rnd.randint(0, W), rnd.randint(0, H), rnd.randint(14, 34); k = rnd.uniform(-10, 8)
        d.ellipse([x - r, y - r * .7, x + r, y + r * .7], fill=tuple(int(max(0, min(255, a + k))) for a in p['lawn']))
    im = im.filter(ImageFilter.GaussianBlur(6)); d = ImageDraw.Draw(im)
    for _ in range(520):  # blades
        x, y = rnd.randint(0, W), rnd.randint(4, H); h = rnd.randint(3, 7); s = rnd.randint(-2, 2)
        d.line([x, y, x + s, y - h], fill=p['blade'] if rnd.random() < .7 else p['tip'], width=1)
    for _ in range(4 + v * 3):
        x, y = rnd.randint(8, W - 8), rnd.randint(8, H - 8); c = rnd.choice(p['flower'])
        for dx, dy in [(-2, 0), (2, 0), (0, -2), (0, 2)]: d.ellipse([x + dx - 1.6, y + dy - 1.6, x + dx + 1.6, y + dy + 1.6], fill=c)
        d.ellipse([x - 1, y - 1, x + 1, y + 1], fill=(255, 200, 60))
    noise(im, rnd, 4); return light(im)
def walk(t):   # the promenade: wooden boardwalk planks running along the sea, 100 × 44 drawn at 200 × 88
    rnd = random.Random(30); wood = (214, 170, 118) if t == 'd' else (122, 96, 140); gap = tuple(int(a * .62) for a in wood)
    im = Image.new('RGB', (200, 88), gap); d = ImageDraw.Draw(im); y = 0
    while y < 88:
        x = -rnd.randint(0, 120)
        while x < 200:
            L = rnd.randint(90, 160); k = rnd.uniform(-12, 10); c = tuple(int(max(0, min(255, a + k))) for a in wood)
            d.rectangle([x + 1, y + 1, x + L - 2, y + 9], fill=c)
            for _ in range(3):   # grain
                gy = y + rnd.randint(2, 8); gx = x + rnd.randint(4, max(5, L - 30)); d.line([gx, gy, gx + rnd.randint(12, 26), gy], fill=tuple(int(a * .9) for a in c))
            d.point([(x + 5, y + 5), (x + L - 7, y + 5)], fill=tuple(int(a * .55) for a in c))   # nails
            x += L
        y += 11
    W0, H0 = im.size; px = im.load()
    for yy in range(H0):
        for xx in range(W0):
            n = rnd.randint(-4, 4); r_, g_, b_ = px[xx, yy]; px[xx, yy] = (max(0, min(255, r_ + n)), max(0, min(255, g_ + n)), max(0, min(255, b_ + n)))
    return im
for t in 'dn':
    walk(t).save(os.path.join(OUT, f'city-tile-walk-{t}.webp'), 'WEBP', quality=80, method=6)
    for v in (0, 1):
        pave(t, v).save(os.path.join(OUT, f'city-tile-pave{v}-{t}.webp'), 'WEBP', quality=80, method=6)
        lawn(t, v).save(os.path.join(OUT, f'city-tile-lawn{v}-{t}.webp'), 'WEBP', quality=80, method=6)
print('tiles written')
