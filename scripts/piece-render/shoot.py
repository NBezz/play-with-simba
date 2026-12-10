# Renders the twelve pieces of the "real" set to src/art/pieces/*.webp (see index.html). usage: python3 scripts/piece-render/shoot.py [out px per square]
import asyncio, base64, io, os, subprocess, sys, time
from PIL import Image, ImageFilter, ImageEnhance
from playwright.async_api import async_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
OUT = os.path.join(ROOT, 'src/art/pieces'); os.makedirs(OUT, exist_ok=True)
PX = int(sys.argv[1]) if len(sys.argv) > 1 else 300
async def main():
    srv = subprocess.Popen(['python3', '-m', 'http.server', '8812', '--bind', '127.0.0.1'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            pg = await b.new_page(viewport={'width': 900, 'height': 1100}); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
            await pg.goto('http://127.0.0.1:8812/scripts/piece-render/index.html'); await pg.wait_for_function('window.ready === true', timeout=30000)
            fr = await pg.evaluate('window.frame'); size = (round(fr['FW'] * PX), round(fr['FH'] * PX))
            for c in 'wb':
                for t in 'kqrbnp':
                    url = await pg.evaluate('([t, c]) => window.renderPiece(t, c)', [t, c])
                    big = Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGBA')
                    # an outline, so a white piece reads on a light square and a dark one on a dark square at phone size
                    rgb = ImageEnhance.Color(ImageEnhance.Contrast(big.convert('RGB')).enhance(1.06 if c == 'w' else 1.12)).enhance(1.25); rgb.putalpha(big.getchannel('A')); big = rgb
                    k = max(3, round(big.width * .014)) | 1
                    edge = big.getchannel('A').filter(ImageFilter.MaxFilter(k)).filter(ImageFilter.MaxFilter(k)).filter(ImageFilter.GaussianBlur(k / 3))
                    under = Image.new('RGBA', big.size, (30, 12, 56, 0) if c == 'w' else (176, 140, 255, 0)); under.putalpha(edge.point(lambda v: int(v * (.95 if c == 'w' else .75))))
                    im = Image.alpha_composite(under, big).resize(size, Image.LANCZOS)
                    im.save(f'{OUT}/{c}{t}.webp', 'WEBP', quality=88, method=6)
            print('frame', fr, 'size', size, 'errors', errs[:4])
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
