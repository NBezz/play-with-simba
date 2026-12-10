# Version 161: the tilted board on Safari's engine is one flat picture leaning back, with no 3D scene inside it, and
# on the tilted board no mark on a square moves. The layer count is read from Chromium's own layer tree with an iPhone's
# browser identity; on CI's WebKit the same page is checked for the absence of a 3D scene.
import asyncio, sys
from playwright.async_api import async_playwright
from browser import launch, NAME
BASE = 'http://localhost:4173'
IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.1 Mobile/15E148 Safari/604.1'
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info)
BUSY = """(() => { const c = window.__simba.controller, b = window.__simba.board;
  c.chess.load('r1b1k2r/ppp2ppp/2n5/1B1pq3/8/8/PPP2PPP/RNBQK2R w KQkq - 0 1');
  b.set({chess: c.chess, interactive: true}); b.setAlerts(new Map([['e1','danger'],['b5','danger'],['c2','danger'],['g2','free']])); b.checkFx && b.checkFx(); })()"""
SCENE = "[...document.querySelectorAll('#board-host, #board-host *')].filter(e => getComputedStyle(e).transformStyle === 'preserve-3d').length"
MOVING = "[...document.querySelectorAll('#board-host .square, #board-host .sq-alert')].filter(e => getComputedStyle(e).animationName !== 'none' || getComputedStyle(e, '::after').animationName !== 'none' || getComputedStyle(e, '::before').animationName !== 'none').length"
async def busy_page(b, ua=None):
    kw = {'viewport': {'width': 390, 'height': 844}, 'has_touch': True}
    if ua: kw['user_agent'] = ua
    pg = await b.new_page(**kw); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.evaluate("localStorage.setItem('simba-view', '3d')"); await pg.reload()
    await pg.wait_for_selector('label.choice:has(input[value=novice])'); await pg.click('label.choice:has(input[value=novice])'); await pg.click('text=Начать партию'); await pg.wait_for_timeout(1200)
    await pg.evaluate(BUSY); await pg.wait_for_timeout(300)
    await pg.click('#board-host .square[data-square="d1"]'); await pg.wait_for_timeout(600)
    return pg, errs
async def layers(pg):
    cdp = await pg.context.new_cdp_session(pg); got = []
    cdp.on('LayerTree.layerTreeDidChange', lambda e: got.append(e.get('layers') or []))
    await cdp.send('LayerTree.enable'); await pg.wait_for_timeout(1200)
    return len(got[-1]) if got else -1
async def main():
    async with async_playwright() as p:
        b = await launch(p)
        if NAME == 'chromium':
            pg, errs = await busy_page(b, IPHONE)
            check('An iPhone is recognised as Safari\'s engine', await pg.evaluate("document.documentElement.dataset.engine") == 'webkit')
            check('On it the tilted board has no 3D scene inside', await pg.evaluate("document.querySelector('#board-host').classList.contains('view-3d')") and await pg.evaluate(SCENE) == 0, await pg.evaluate(SCENE))
            n_flat = await layers(pg)
            check('In a busy moment no square or mark moves on the tilted board', await pg.evaluate(MOVING) == 0, await pg.evaluate(MOVING))
            check('No page errors (iPhone)', not errs, errs[:3]); await pg.close()
            pg, errs = await busy_page(b)
            check('Chromium on a computer keeps the 3D scene of standing pieces', await pg.evaluate("document.documentElement.dataset.engine || ''") == '' and await pg.evaluate(SCENE) > 0)
            n_scene = await layers(pg)
            check('The flat picture needs far fewer layers than the scene', 0 < n_flat <= 90 and n_flat * 2 < n_scene, [n_flat, n_scene])
            check('No page errors (computer)', not errs, errs[:3]); await pg.close()
            # the flat board keeps its animations
            pg = await b.new_page(viewport={'width': 1280, 'height': 900})
            await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.evaluate("localStorage.setItem('simba-view', 'flat')"); await pg.reload()
            await pg.wait_for_selector('label.choice:has(input[value=novice])'); await pg.click('label.choice:has(input[value=novice])'); await pg.click('text=Начать партию'); await pg.wait_for_timeout(1200)
            await pg.evaluate(BUSY); await pg.wait_for_timeout(200)
            check('The flat board keeps its pulsing check mark', await pg.evaluate("(() => { const q = document.querySelector('#board-host .square[data-check]'); return q ? getComputedStyle(q, '::before').animationName : 'no check square'; })()") == 'checkpulse', await pg.evaluate("(() => { const q = document.querySelector('#board-host .square[data-check]'); return q ? getComputedStyle(q, '::before').animationName : 'no check square'; })()"))
            await pg.close()
        else:
            pg, errs = await busy_page(b)
            check('WebKit is recognised as Safari\'s engine', await pg.evaluate("document.documentElement.dataset.engine") == 'webkit')
            check('In WebKit the tilted board has no 3D scene inside', await pg.evaluate(SCENE) == 0, await pg.evaluate(SCENE))
            check('In a busy moment no square or mark moves', await pg.evaluate(MOVING) == 0)
            check('No page errors', not errs, errs[:3]); await pg.close()
        await b.close()
    print(f'{sum(res)}/{len(res)} passed')
    return all(res)
sys.exit(0 if asyncio.run(main()) else 1)
