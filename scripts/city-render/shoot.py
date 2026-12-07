# Render KayKit models to transparent PNG sprites with headless Chromium (three.js), then crop to content.
import asyncio, base64, io, json, os, sys, subprocess, time
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
from PIL import Image
from playwright.async_api import async_playwright
JOBS = json.loads(sys.argv[1]); OUT = sys.argv[2]; meta = {}
async def main():
    srv = subprocess.Popen(['python3', '-m', 'http.server', '8811', '--bind', '127.0.0.1'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            pg = await b.new_page(viewport={'width': 1024, 'height': 1024})
            errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
            await pg.goto('http://127.0.0.1:8811/scripts/city-render/index.html'); await pg.wait_for_function('window.ready === true', timeout=20000)
            ems = sorted(({j.get('opt', {}).get('em') for j in JOBS} | {j.get('opt', {}).get('pal') for j in JOBS}) - {None})
            if ems: await pg.evaluate('(n) => window.preload(n)', ems)
            for job in JOBS:
                r = await pg.evaluate('([n, o]) => window.renderModel(n, o)', [job['models'], job.get('opt', {})])
                im = Image.open(io.BytesIO(base64.b64decode(r['url'].split(',')[1]))).convert('RGBA')
                bb = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
                if bb: im = im.crop(bb)
                ax, ay = r['anchor'][0] - bb[0], r['anchor'][1] - bb[1]
                im.save(f"{OUT}/{job['name']}.png"); meta[job['name']] = {'w': im.width, 'h': im.height, 'ax': round(ax, 1), 'ay': round(ay, 1)}; print(job['name'], meta[job['name']])
            if errs: print('errors:', errs[:5])
            mp = f'{OUT}/meta.json'
            try: old = json.load(open(mp))
            except Exception: old = {}
            old.update(meta); json.dump(old, open(mp, 'w'), indent=1)
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
