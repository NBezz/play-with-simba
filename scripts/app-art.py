# The store app's icon and launch screen, drawn from the club's own Simba artwork (art/simba-reach-full.png) on the
# game's purple-to-pink evening sky. Writes every size the iOS and Android projects in mobile/ expect, over the
# placeholders Capacitor put there. Also writes docs/store/icon-1024.png for the store pages.
#   python3 scripts/app-art.py
from PIL import Image, ImageDraw, ImageFilter
import os, glob
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAT = Image.open(os.path.join(ROOT, 'art', 'simba-reach-full.png')).convert('RGBA')
TOP, BOTTOM, NIGHT = (58, 29, 104), (234, 60, 138), (26, 12, 56)
def sky(w, h, top=TOP, bottom=BOTTOM):
    g = Image.new('RGB', (1, 256))
    for y in range(256):
        t = y / 255; g.putpixel((0, y), tuple(round(a + (b - a) * t) for a, b in zip(top, bottom)))
    return g.resize((w, h), Image.BICUBIC)
def cat(h):
    box = CAT.getbbox(); c = CAT.crop(box); s = h / c.height
    return c.resize((max(1, round(c.width * s)), max(1, round(c.height * s))), Image.LANCZOS)
def glow(img, r):
    a = img.split()[3].filter(ImageFilter.GaussianBlur(r)); g = Image.new('RGBA', img.size, (255, 230, 160, 0)); g.putalpha(a.point(lambda v: v * .35)); return g
# (the artwork is a bust cut off at the bottom: the cut always lies on an edge, the icon's own or a round badge's)
def icon(size, scale=.84, bg=True):
    im = sky(size, size).convert('RGBA') if bg else Image.new('RGBA', (size, size), (0, 0, 0, 0))
    c = cat(round(size * scale)); x = (size - c.width) // 2; y = size - c.height if bg else (size - c.height) // 2
    im.alpha_composite(c, (x, y)); return im
def badge(d):
    b = sky(d, d).convert('RGBA'); c = cat(round(d * .86)); b.alpha_composite(c, ((d - c.width) // 2, d - c.height))
    m = Image.new('L', (d * 4, d * 4), 0); ImageDraw.Draw(m).ellipse((0, 0, d * 4 - 1, d * 4 - 1), fill=255); b.putalpha(m.resize((d, d), Image.LANCZOS)); return b
def splash(w, h):
    im = sky(w, h, NIGHT, (110, 34, 120)).convert('RGBA'); d = round(min(w, h) * .46)
    g = Image.new('RGBA', (d + d // 2, d + d // 2), (0, 0, 0, 0)); ImageDraw.Draw(g).ellipse((d // 4, d // 4, d // 4 + d, d // 4 + d), fill=(255, 61, 139, 120)); g = g.filter(ImageFilter.GaussianBlur(d / 10))
    im.alpha_composite(g, ((w - g.width) // 2, (h - g.height) // 2)); im.alpha_composite(badge(d), ((w - d) // 2, (h - d) // 2)); return im.convert('RGB')
M = os.path.join(ROOT, 'mobile')
# iOS: one 1024 icon (no transparency allowed) and the launch image
icon(1024).convert('RGB').save(os.path.join(M, 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'))
# iOS 18 and later: a dark icon (the cat on the night sky) and a tinted one (the cat in grey, the phone adds the tint)
ICONS = os.path.join(M, 'ios/App/App/Assets.xcassets/AppIcon.appiconset')
dark = sky(1024, 1024, NIGHT, (58, 29, 104)).convert('RGBA'); c = cat(round(1024 * .84)); dark.alpha_composite(c, ((1024 - c.width) // 2, 1024 - c.height))
dark.convert('RGB').save(os.path.join(ICONS, 'AppIcon-dark.png'))
tint = Image.new('RGBA', (1024, 1024), (0, 0, 0, 255)); g = c.convert('LA').convert('RGBA'); tint.alpha_composite(g, ((1024 - c.width) // 2, 1024 - c.height))
tint.convert('L').save(os.path.join(ICONS, 'AppIcon-tinted.png'))
import json
json.dump({'images': [
  {'filename': 'AppIcon-512@2x.png', 'idiom': 'universal', 'platform': 'ios', 'size': '1024x1024'},
  {'appearances': [{'appearance': 'luminosity', 'value': 'dark'}], 'filename': 'AppIcon-dark.png', 'idiom': 'universal', 'platform': 'ios', 'size': '1024x1024'},
  {'appearances': [{'appearance': 'luminosity', 'value': 'tinted'}], 'filename': 'AppIcon-tinted.png', 'idiom': 'universal', 'platform': 'ios', 'size': '1024x1024'}],
  'info': {'author': 'xcode', 'version': 1}}, open(os.path.join(ICONS, 'Contents.json'), 'w'), indent=2)
for f in glob.glob(os.path.join(M, 'ios/App/App/Assets.xcassets/Splash.imageset/*.png')):
    w, h = Image.open(f).size; splash(w, h).save(f)
# Android: full icons, round icons, adaptive foreground (the cat inside the middle 66%), launch images
res = os.path.join(M, 'android/app/src/main/res')
for f in glob.glob(os.path.join(res, 'mipmap-*/ic_launcher.png')):
    s = Image.open(f).size[0]; icon(s).save(f)
for f in glob.glob(os.path.join(res, 'mipmap-*/ic_launcher_round.png')):
    s = Image.open(f).size[0]; im = icon(s); m = Image.new('L', (s, s), 0); ImageDraw.Draw(m).ellipse((0, 0, s - 1, s - 1), fill=255); im.putalpha(m); im.save(f)
for f in glob.glob(os.path.join(res, 'mipmap-*/ic_launcher_foreground.png')):
    s = Image.open(f).size[0]; im = Image.new('RGBA', (s, s), (0, 0, 0, 0)); d = round(s * .66); im.alpha_composite(badge(d), ((s - d) // 2, (s - d) // 2)); im.save(f)
for f in glob.glob(os.path.join(res, 'drawable*/splash.png')):
    w, h = Image.open(f).size; splash(w, h).save(f)
# the adaptive icon's background: the same sky, as a picture
os.makedirs(os.path.join(ROOT, 'docs/store'), exist_ok=True)
icon(1024).convert('RGB').save(os.path.join(ROOT, 'docs/store/icon-1024.png'))
icon(512).convert('RGB').save(os.path.join(ROOT, 'docs/store/icon-512.png'))
print('app-art: icons and launch images written')
