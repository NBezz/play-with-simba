# Browser checks of versions 180-181: the "real" chess set (pictures of pieces turned in 3D) is a choice in the style
# menu, loads fully and is kept; the club's drawn set is the first choice (v181 took back v180's switch).
import asyncio, sys
from playwright.async_api import async_playwright
from browser import launch
BASE = 'http://localhost:4173'
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info, flush=True)
STATE = """(() => { const d = s => getComputedStyle(document.querySelector('#pc-wn ' + s)).display; const ims = [...document.querySelectorAll('.ps-real image')];
  return {set: document.documentElement.dataset.pieces, real: d('.ps-real'), std: d('.ps-std'), ground: d('.pc-ground'), geo: d('.ps-geo'), n: ims.length, hrefs: ims.filter(i => /\\.webp/.test(i.getAttribute('href') || '')).length}; })()"""
LOADED = """async () => { const us = [...document.querySelectorAll('.ps-real image')].map(i => i.getAttribute('href')); let ok = 0;
  await Promise.all(us.map(u => new Promise(r => { const im = new Image(); im.onload = () => { if (im.naturalWidth > 200) ok++; r(); }; im.onerror = r; im.src = u; }))); return ok; }"""
async def main():
    async with async_playwright() as p:
        b = await launch(p)
        for tag, vw, vh in (('phone', 402, 874), ('desk', 1440, 900)):
            pg = await b.new_page(viewport={'width': vw, 'height': vh}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(600)
            st = await pg.evaluate(STATE)
            check(f'{tag}: a new player gets the drawn club set (v181)', st['set'] == 'club' and st['real'] == 'none' and st['std'] != 'none' and st['ground'] != 'none', st)
            await pg.click('#style-toggle'); await pg.wait_for_selector('.style-menu')
            order = await pg.evaluate("[...document.querySelectorAll('.style-menu .swatch.pieces')].map(b => b.className.match(/pieces-(\\w+)/)[1])")
            check(f'{tag}: the 3D set is offered last in the style menu', order == ['club', 'classic', 'neon', 'geo', 'real'], order)
            await pg.click('.swatch.pieces-real'); await pg.wait_for_function("getComputedStyle(document.querySelector('#pc-wn .ps-real')).display === 'inline'", timeout=10000)
            st = await pg.evaluate(STATE)
            check(f'{tag}: choosing it shows the pictures and hides the drawn set', st['real'] == 'inline' and st['std'] == 'none' and st['ground'] == 'none' and st['hrefs'] == 12, st)
            check(f'{tag}: all twelve pictures load', await pg.evaluate(LOADED) == 12)
            await pg.keyboard.press('Escape'); await pg.reload(); await pg.wait_for_timeout(300)
            check(f'{tag}: the choice is kept on the next visit', (await pg.evaluate(STATE))['real'] == 'inline')
            await pg.click('#style-toggle'); await pg.click('.swatch.pieces-geo'); st = await pg.evaluate(STATE)
            check(f'{tag}: the geometric set still works', st['set'] == 'geo' and st['real'] == 'none' and st['geo'] != 'none', st)
            await pg.click('.swatch.pieces-club'); st = await pg.evaluate(STATE)
            check(f'{tag}: and the club set again', st['set'] == 'club' and st['real'] == 'none' and st['std'] != 'none', st)
            await pg.keyboard.press('Escape')
            # a player whom v180 moved to the 3D set goes back once; board and scene are kept
            await pg.evaluate("localStorage.setItem('simba-look', JSON.stringify({pieces: 'real', board: 'wood', scene: 'day', v: 2}))"); await pg.reload(); await pg.wait_for_timeout(600)
            look = await pg.evaluate("JSON.parse(localStorage.getItem('simba-look'))")
            check(f'{tag}: a player moved by v180 is back on the club set, board and scene kept', look['pieces'] == 'club' and look['board'] == 'wood' and look['scene'] == 'day' and look['v'] == 3, look)
            await pg.evaluate("localStorage.setItem('simba-look', JSON.stringify({pieces: 'neon', board: 'club', scene: 'lights', v: 2}))"); await pg.reload(); await pg.wait_for_timeout(600)
            check(f'{tag}: a player who chose neon keeps neon', (await pg.evaluate(STATE))['set'] == 'neon')
            check(f'{tag}: no errors on the page', not errs, errs[:3])
            await pg.close()
        await b.close()
    print(f'SUMMARY {sum(res)} / {len(res)}'); sys.exit(0 if all(res) else 1)
asyncio.run(main())
