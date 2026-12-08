# «Город на доске», how it looks (v176): every picture on the board loads, by day and at night, on a phone and a
# desktop, and the board looks as it did in the stored screenshots (test/fixtures/city-visual). A small difference
# from anti-aliasing passes; a missing picture, a wrong palette or a building out of place does not.
# Run `python3 test/city_visual.py --update` after a change to the look that is meant, to store new screenshots.
import asyncio, sys, os, io
from playwright.async_api import async_playwright
from PIL import Image, ImageChops, ImageStat
from browser import launch
BASE = 'http://localhost:4173'
DIR = os.path.join(os.path.dirname(__file__), 'fixtures', 'city-visual')
UPDATE = '--update' in sys.argv
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info)
LOADED = """async () => { const hs = [...document.querySelectorAll('.city-svg image')].map(i => i.getAttribute('href'));
  const bad = []; await Promise.all(hs.map(h => new Promise(ok => { const im = new Image(); im.onload = () => { if (!im.naturalWidth) bad.push(h); ok(); };
  im.onerror = () => { bad.push(h); ok(); }; im.src = h; }))); return [hs.length, bad.map(h => h.slice(0, 60))]; }"""
def differs(a, b):   # the largest share of changed pixels in any one of 16 × 16 pieces of the picture
    if a.size != b.size: return 1.0
    d = ImageChops.difference(a.convert('RGB'), b.convert('RGB')).convert('L').point(lambda v: 255 if v >= 48 else 0)
    w, h = d.size; worst = 0
    for i in range(16):
        for j in range(16):
            box = (w * i // 16, h * j // 16, w * (i + 1) // 16, h * (j + 1) // 16); n = (box[2] - box[0]) * (box[3] - box[1])
            worst = max(worst, d.crop(box).histogram()[255] / n)
    return worst
async def main():
    os.makedirs(DIR, exist_ok=True)
    async with async_playwright() as p:
        b = await launch(p)
        for vw, vh in ((402, 874), (1440, 900)):
            tag = 'phone' if vw < 500 else 'desk'
            for theme in ('beach', 'night'):
                pg = await b.new_page(viewport={'width': vw, 'height': vh}, device_scale_factor=1); errs = []
                pg.on('pageerror', lambda e: errs.append(str(e)))
                await pg.clock.set_fixed_time('2026-12-08T15:00:00')   # a fixed day (the fifth night of Hanukkah) and moment
                await pg.goto(BASE + '/ru-play-with-simba'); await pg.wait_for_timeout(300)
                stars = '{' + ','.join(f'"L{i}":3' for i in range(1, 25)) + '}'
                await pg.evaluate(f"localStorage.clear(); localStorage.setItem('simba-theme', '{theme}'); localStorage.setItem('simba-city', JSON.stringify({{stars: {stars}, last: '', town: []}}))")
                await pg.reload(); await pg.wait_for_timeout(300)
                for lid in ('L1', 'L12', 'L24'):
                    await pg.goto(f'{BASE}/ru-play-with-simba#city-{lid}'); await pg.wait_for_selector('.city-svg'); await pg.wait_for_timeout(900)
                    n, bad = await pg.evaluate(LOADED)
                    check(f'{tag} {theme} {lid}: all {n} pictures on the board load', n > 60 and not bad, bad[:3])
                    await pg.evaluate("document.querySelector('.city-svg').scrollIntoView({block: 'center'})"); await pg.wait_for_timeout(300)
                    # moving things (waves, birds, lights) stand still at their first moment, so two runs agree
                    await pg.evaluate("(() => { const s = document.querySelector('.city-svg'); s.pauseAnimations?.(); s.setCurrentTime?.(0); document.getAnimations().forEach(a => { a.pause(); a.currentTime = 0; }); })()"); await pg.wait_for_timeout(100)
                    shot = Image.open(io.BytesIO(await pg.locator('.city-svg').screenshot(animations='disabled')))
                    name = os.path.join(DIR, f'{tag}-{theme}-{lid}.webp')
                    if UPDATE or not os.path.exists(name):
                        shot.convert('RGB').save(name, 'WEBP', lossless=True, method=6); check(f'{tag} {theme} {lid}: screenshot stored', True)
                    else:
                        share = differs(shot, Image.open(name)); check(f'{tag} {theme} {lid}: looks as stored (at most {share:.1%} of a piece changed)', share < .12, f'{share:.2%}')
                check(f'{tag} {theme}: no errors on the page', not errs, errs[:2])
                await pg.close()
        await b.close()
    print(f'SUMMARY {sum(res)} / {len(res)}'); sys.exit(0 if all(res) else 1)
if __name__ == '__main__': asyncio.run(main())
