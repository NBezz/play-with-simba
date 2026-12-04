# Cuts a few Simba poses into layers (base + ears / tail / arm) so they can move on their own.
# Each layer keeps the full canvas, so the files stack without any offsets. Output: src/art/simba-<pose>-<part>.webp
import sys, json
from PIL import Image, ImageDraw, ImageFilter, ImageChops
R = __import__('pathlib').Path(__file__).resolve().parent.parent
# part: polygon cut out of the base, 'keep' = extra polygon that stays in both (hides the seam), pivot, test angle
POSES = {
 'hello': {'parts': {
   'tail': {'cut': [(272,185),(353,185),(353,380),(262,380),(262,332),(272,300)], 'keep': [(254,332),(268,332),(268,374),(254,374)], 'pivot': (262,352), 'deg': 7},
   'arm':  {'cut': [(0,88),(70,88),(80,150),(96,196),(98,236),(60,262),(0,262)], 'keep': [(88,200),(112,200),(112,250),(88,250)], 'pivot': (100,232), 'deg': 10},
   'earl': {'cut': [(70,0),(142,0),(140,40),(84,84),(70,70)], 'keep': [(84,84),(140,40),(150,54),(94,98)], 'pivot': (112,64), 'deg': 7},
   'earr': {'cut': [(226,42),(240,0),(300,0),(300,104),(270,104)], 'keep': [(226,42),(270,104),(258,112),(214,54)], 'pivot': (248,74), 'deg': 7}}},
 'sleep': {'parts': {
   'earl': {'cut': [(0,330),(130,330),(72,528),(0,528)], 'keep': [(130,330),(72,528),(96,536),(154,338)], 'pivot': (100,430), 'deg': 4},
   'earr': {'cut': [(392,240),(400,135),(522,135),(538,262)], 'keep': [(392,240),(538,262),(536,282),(390,260)], 'pivot': (465,250), 'deg': 4}}},
}
out = R / 'src/art'; meta = {}
for pose, spec in POSES.items():
    im = Image.open(R / f'art/simba-{pose}-full.png').convert('RGBA'); W, H = im.size
    base = im.copy(); layers = {}
    for part, p in spec['parts'].items():
        cut = Image.new('L', im.size, 0); ImageDraw.Draw(cut).polygon(p['cut'], fill=255)
        keep = Image.new('L', im.size, 0); ImageDraw.Draw(keep).polygon(p['keep'], fill=255)
        both = ImageChops.lighter(cut, keep).filter(ImageFilter.GaussianBlur(.6))
        layer = im.copy(); layer.putalpha(ImageChops.multiply(im.getchannel('A'), both)); layers[part] = layer
        a = ImageChops.multiply(base.getchannel('A'), ImageChops.invert(ImageChops.subtract(cut, keep)))
        base.putalpha(a)
    s = min(1, 560 / max(W, H)); size = (round(W * s), round(H * s))
    base.resize(size, Image.LANCZOS).save(out / f'simba-{pose}-base.webp', quality=86, method=6)
    meta[pose] = {'w': size[0], 'h': size[1], 'parts': {}}
    for part, layer in layers.items():
        layer.resize(size, Image.LANCZOS).save(out / f'simba-{pose}-{part}.webp', quality=86, method=6)
        px, py = spec['parts'][part]['pivot']; meta[pose]['parts'][part] = [round(px / W * 100, 1), round(py / H * 100, 1)]
    # preview: every part at +deg and -deg
    for sign in (1, -1):
        prev = Image.new('RGBA', im.size, (40, 40, 60, 255)); prev.alpha_composite(base)
        for part, layer in layers.items():
            p = spec['parts'][part]; prev.alpha_composite(layer.rotate(sign * p['deg'], center=p['pivot'], resample=Image.BICUBIC))
        prev.convert('RGB').save(f'/tmp/layer-{pose}-{"p" if sign > 0 else "m"}.png')
print(json.dumps(meta))
