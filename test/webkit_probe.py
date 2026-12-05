# Prints what the page does after a few key actions, to see where a browser differs (used in CI for WebKit).
import asyncio, json
from playwright.async_api import async_playwright
from browser import launch, NAME
BASE = 'http://localhost:4173'
STATE = '''() => ({mode: document.getElementById('simba-app').dataset.mode, hash: location.hash, ctrl: !!(window.__simba && window.__simba.controller),
  vt: typeof document.startViewTransition, vis: document.visibilityState, vtAttr: document.documentElement.dataset.vt || '',
  anims: document.getAnimations().length, running: document.getAnimations().filter(a => a.playState === 'running').map(a => Math.round(a.currentTime || 0)).slice(0, 6),
  raf: window.__rafCount || 0})'''
async def main():
    async with async_playwright() as p:
        b = await launch(p)
        pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        pg.on('console', lambda m: print('  console', m.type, m.text[:200]))
        await pg.add_init_script("window.__rafCount = 0; (function tick() { window.__rafCount++; requestAnimationFrame(tick); })();")
        await pg.goto(BASE + '/ru-play-with-simba'); await pg.wait_for_timeout(1500)
        print(NAME, 'home', json.dumps(await pg.evaluate(STATE)))
        await pg.click('[data-start=hw]')
        for ms in [100, 500, 1500, 4000]:
            await pg.wait_for_timeout(ms)
            print('after click +', ms, json.dumps(await pg.evaluate(STATE)))
        await pg.evaluate("document.querySelector('[data-mode-tab=daily]').click()")
        await pg.wait_for_timeout(1500)
        print('tab daily', json.dumps(await pg.evaluate(STATE)))
        # a move by clicking squares in puzzle 1
        await pg.goto(BASE + '/ru-play-with-simba#position-1'); await pg.wait_for_timeout(1500)
        print('puzzle', json.dumps(await pg.evaluate(STATE)))
        await pg.click('#board-host .square[data-square="c3"]'); await pg.wait_for_timeout(300)
        sel = await pg.evaluate("[...document.querySelectorAll('#board-host .square')].filter(s => s.getAttribute('aria-selected') === 'true' || s.dataset.selected).map(s => s.dataset.square)")
        await pg.click('#board-host .square[data-square="b5"]')
        for ms in [300, 900, 3000]:
            await pg.wait_for_timeout(ms)
            fb = await pg.inner_text('.feedback')
            print('after move +', ms, 'selected', sel, json.dumps(await pg.evaluate(STATE)), '|', fb.split('\n')[0][:80])
        await b.close()
asyncio.run(main())
