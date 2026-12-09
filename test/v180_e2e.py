# Browser checks of version 180: the "real" chess set (pictures of pieces turned in 3D) is the first choice, loads fully,
# can be changed in the style menu and comes back; a player who had chosen another set keeps it.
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
            await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.evaluate("localStorage.clear()"); await pg.reload()
            await pg.wait_for_function("getComputedStyle(document.querySelector('#pc-wn .ps-real')).display === 'inline'", timeout=10000)
            st = await pg.evaluate(STATE)
            check(f'{tag}: a new player gets the real set: pictures shown, the drawn set and its shadow hidden', st == {'set': 'real', 'real': 'inline', 'std': 'none', 'ground': 'none', 'geo': 'none', 'n': 12, 'hrefs': 12}, st)
            check(f'{tag}: all twelve pictures load', await pg.evaluate(LOADED) == 12)
            await pg.reload(); await pg.wait_for_timeout(150)
            check(f'{tag}: on the next visit the set is there at once', (await pg.evaluate(STATE))['real'] == 'inline')
            await pg.click('label.choice:has(input[value=w])'); await pg.click('label.choice:has(input[value=novice])'); await pg.click('text=Начать партию'); await pg.wait_for_timeout(1200)
            await pg.click('#board-host .square[data-square="e2"]'); await pg.click('#board-host .square[data-square="e4"]')
            await pg.wait_for_function("() => window.__simba.controller.chess.turn() === 'w'", timeout=20000)
            check(f'{tag}: a game is played with the set', await pg.evaluate("document.querySelectorAll('#board-host .pc use').length") == 32)
            await pg.locator('#board-host').screenshot(path=f'shots/v180-{tag}-board.png')
            # the style menu: the real set first and chosen; another set, and back
            if await pg.locator('#style-toggle').is_visible():
                await pg.click('#style-toggle'); await pg.wait_for_selector('.style-menu')
                first = await pg.evaluate("(() => { const b = document.querySelector('.style-menu .swatch.pieces'); return [b.className, b.getAttribute('aria-pressed'), b.textContent]; })()")
                check(f'{tag}: the style menu offers the real set first, chosen', 'pieces-real' in first[0] and first[1] == 'true' and 'Объёмные' in first[2], first)
                await pg.click('.swatch.pieces-club'); st = await pg.evaluate(STATE)
                check(f'{tag}: the club set can be chosen', st['set'] == 'club' and st['real'] == 'none' and st['std'] != 'none' and st['ground'] != 'none', st)
                await pg.click('.swatch.pieces-geo'); st = await pg.evaluate(STATE)
                check(f'{tag}: the geometric set still works', st['set'] == 'geo' and st['real'] == 'none' and st['geo'] != 'none', st)
                await pg.click('.swatch.pieces-real'); st = await pg.evaluate(STATE)
                check(f'{tag}: and the real set again', st['real'] == 'inline' and st['std'] == 'none', st)
                await pg.keyboard.press('Escape')
            # players from before: the old first choice moves to the new one once, a chosen set stays
            await pg.evaluate("localStorage.setItem('simba-look', JSON.stringify({pieces: 'club', board: 'wood', scene: 'day'}))"); await pg.reload(); await pg.wait_for_timeout(600)
            look = await pg.evaluate("JSON.parse(localStorage.getItem('simba-look'))")
            check(f'{tag}: a player still on the old first set moves to the real one, board and scene kept', look['pieces'] == 'real' and look['board'] == 'wood' and look['scene'] == 'day', look)
            await pg.evaluate("localStorage.setItem('simba-look', JSON.stringify({pieces: 'neon', board: 'club', scene: 'lights'}))"); await pg.reload(); await pg.wait_for_timeout(600)
            st = await pg.evaluate(STATE)
            check(f'{tag}: a player who chose neon keeps neon', st['set'] == 'neon' and st['real'] == 'none' and st['std'] != 'none', st)
            await pg.evaluate("localStorage.setItem('simba-look', JSON.stringify({pieces: 'club', board: 'club', scene: 'lights', v: 2}))"); await pg.reload(); await pg.wait_for_timeout(600)
            check(f'{tag}: choosing the club set after the move is kept', (await pg.evaluate(STATE))['set'] == 'club')
            check(f'{tag}: no errors on the page', not errs, errs[:3])
            await pg.close()
        await b.close()
    print(f'SUMMARY {sum(res)} / {len(res)}'); sys.exit(0 if all(res) else 1)
asyncio.run(main())
