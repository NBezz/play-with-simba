# Browser checks of version 183: the board skin "Как в клубе" (squares cut from the club's own photo) can be chosen
# and is kept, its four pictures load, and the wooden set (taller than a square) is not cut at its own box.
import asyncio, sys
from playwright.async_api import async_playwright
from browser import launch
BASE = 'http://localhost:4173'
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info, flush=True)
TILES = """async () => { const us = new Set(); for (const q of document.querySelectorAll('.board .square')) { const m = getComputedStyle(q).backgroundImage.match(/url\\("?([^")]+)/); if (m) us.add(m[1]); }
  let ok = 0; await Promise.all([...us].map(u => new Promise(r => { const im = new Image(); im.onload = () => { if (im.naturalWidth >= 100) ok++; r(); }; im.onerror = r; im.src = u; }))); return {n: us.size, ok}; }"""
async def main():
    async with async_playwright() as p:
        b = await launch(p)
        for tag, vw, vh in (('phone', 402, 874), ('desk', 1440, 900)):
            pg = await b.new_page(viewport={'width': vw, 'height': vh}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(600)
            check(f'{tag}: a new player still gets the club board and the club set', await pg.evaluate("document.documentElement.dataset.board + '/' + document.documentElement.dataset.pieces") == 'club/club')
            await pg.click('#style-toggle'); await pg.wait_for_selector('.style-menu')
            order = await pg.evaluate("[...document.querySelectorAll('.style-menu .swatch.board')].map(b => b.className.match(/board-(\\w+)/)[1])")
            check(f'{tag}: the club board is offered in the style menu', order == ['club', 'wood', 'marble', 'sand', 'clubwood'], order)
            await pg.click('.swatch.board-clubwood'); await pg.wait_for_timeout(300)
            t = await pg.evaluate(TILES)
            check(f'{tag}: its four square pictures load', t['n'] == 4 and t['ok'] == 4, t)
            await pg.click('.swatch.pieces-real'); await pg.wait_for_function("getComputedStyle(document.querySelector('#pc-wn .ps-real')).display === 'inline'", timeout=10000)
            await pg.keyboard.press('Escape'); await pg.reload(); await pg.wait_for_timeout(500)
            check(f'{tag}: board and set are kept on the next visit', await pg.evaluate("document.documentElement.dataset.board + '/' + document.documentElement.dataset.pieces") == 'clubwood/real')
            g = await pg.evaluate("""(() => { const pc = document.querySelector('.pc'), s = pc.querySelector('.pc-svg'), a = pc.getBoundingClientRect(), c = getComputedStyle(s); return {pad: parseFloat(c.paddingTop), cell: a.width, name: document.querySelector('.swatch.board-clubwood') ? 1 : 0}; })()""")
            check(f'{tag}: the tall wooden pieces have room above their square', g['pad'] > g['cell'] * .5, g)
            names = {}
            for lang in ('ru', 'he', 'en', 'fr'):
                await pg.goto(BASE + ('/play-with-simba#play' if lang == 'en' else f'/{lang}-play-with-simba#play')); await pg.wait_for_timeout(400); await pg.click('#style-toggle'); await pg.wait_for_selector('.style-menu')
                names[lang] = await pg.evaluate("(document.querySelector('.swatch.board-clubwood').getAttribute('aria-label') || document.querySelector('.swatch.board-clubwood').title || document.querySelector('.swatch.board-clubwood').textContent).trim()")
                await pg.keyboard.press('Escape')
            check(f'{tag}: the skin is named in four languages', len(set(names.values())) == 4 and all(names.values()), names)
            check(f'{tag}: no script errors', not errs, errs[:2]); await pg.close()
        await b.close()
    print(f'{sum(res)}/{len(res)}'); sys.exit(0 if all(res) else 1)
asyncio.run(main())
