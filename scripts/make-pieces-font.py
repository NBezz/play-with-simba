# Makes the board font for the game from the site's chess-pieces.woff2 (Noto Sans Symbols 2, OFL):
# the cross is taken off the bishop (a classic diagonal slit instead) and off the king (a round finial instead).
import sys, math
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen

src, out = sys.argv[1], sys.argv[2]
f = TTFont(src)
cmap = f.getBestCmap(); gs = f.getGlyphSet(); glyf = f['glyf']

def contours(name):
    pen = RecordingPen(); gs[name].draw(pen)
    res, cur = [], []
    for op, args in pen.value:
        cur.append((op, args))
        if op in ('closePath', 'endPath'): res.append(cur); cur = []
    return res

def area(points):
    return sum(points[i][0] * points[i - 1][1] - points[i - 1][0] * points[i][1] for i in range(len(points))) / 2

def pts(c): return [p for _, a in c for p in a]

def polygon(points, sign):
    if (area(points) > 0) != (sign > 0): points = points[::-1]
    return [('moveTo', (points[0],))] + [('lineTo', (p,)) for p in points[1:]] + [('closePath', ())]

def write(name, cs):
    pen = TTGlyphPen(gs)
    for c in cs:
        for op, args in c: getattr(pen, op)(*args)
    g = pen.glyph(); glyf[name] = g
    g.recalcBounds(glyf)

# Bishop: drop the cross-shaped hole, cut a diagonal slit with the same winding as a hole.
b = cmap[0x265D]; cs = contours(b)
cross = max(cs[1:], key=lambda c: max(p[1] for p in pts(c)))
hole_sign = area(pts(cross))
cs.remove(cross)
slit = [(436, 360), (462, 342), (592, 500), (566, 518)]
cs.append(polygon(slit, hole_sign))
write(b, cs)

# King: flatten the cross on the outer outline into a short post and put a ball on it.
k = cmap[0x265A]; cs = contours(k)
outer = cs[0]; outer_sign = area(pts(outer))
TOP = 640
new = []
for op, args in outer:
    args = tuple((min(max(x, 470), 530), TOP) if y > TOP else (x, y) for x, y in args)
    new.append((op, args))
cs[0] = new
ball = [(500 + 46 * math.cos(t / 24 * 2 * math.pi), 676 + 46 * math.sin(t / 24 * 2 * math.pi)) for t in range(24)]
cs.append(polygon(ball, outer_sign))
write(k, cs)

# Give the modified font its own name (OFL 1.1).
for rec in f['name'].names:
    if rec.nameID in (1, 4): rec.string = 'Tsameret Pieces'
    if rec.nameID == 6: rec.string = 'TsameretPieces-Regular'
    if rec.nameID == 3: rec.string = '2.008;Tsameret;TsameretPieces (modified from Noto Sans Symbols 2)'
f.flavor = 'woff2'; f.save(out)
print('saved', out)
