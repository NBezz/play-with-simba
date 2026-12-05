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
        # the main suite's first puzzle on a phone-sized page: wrong move, two hints, then the right move
        pg = await b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True)
        B = """() => { const b = window.__simba.board, c = window.__simba.controller, r = document.querySelector('#board-host .square[data-square="c3"]').getBoundingClientRect(), el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          return {interactive: b.interactive, selected: b.selected, targets: (b.targets || []).length, finished: c.finished, fen: c.chess.fen().split(' ')[0], hit: el ? el.tagName + '.' + el.className.baseVal + el.className : null, running: b.running.size}; }"""
        await pg.goto(BASE + '/ru-play-with-simba#position-1'); await pg.wait_for_timeout(400)
        print('m start', json.dumps(await pg.evaluate(B)))
        await pg.click('#board-host .square[data-square="c5"]'); await pg.click('#board-host .square[data-square="b5"]')
        await pg.wait_for_timeout(900); print('m after wrong', json.dumps(await pg.evaluate(B)))
        await pg.wait_for_timeout(1200); print('m restored?', json.dumps(await pg.evaluate(B)))
        await pg.click('text=Подсказка'); await pg.click('text=Подсказка'); print('m hints', json.dumps(await pg.evaluate(B)))
        await pg.click('#board-host .square[data-square="c3"]'); print('m c3 clicked', json.dumps(await pg.evaluate(B)))
        await pg.click('#board-host .square[data-square="b5"]'); await pg.wait_for_timeout(900)
        print('m b5 clicked', json.dumps(await pg.evaluate(B)), (await pg.inner_text('.feedback')).split(chr(10))[0][:60])
        # three ways to press a square on a fresh phone-sized page with touch: mouse click, tap, and the button's click()
        for how in ['click', 'tap', 'js']:
            ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True)
            q = await ctx.new_page()
            await q.goto(BASE + '/ru-play-with-simba#position-1'); await q.wait_for_timeout(3000)
            sel = '#board-host .square[data-square="c3"]'
            if how == 'click': await q.click(sel)
            elif how == 'tap': await q.tap(sel)
            else: await q.evaluate(f"document.querySelector('{sel}').click()")
            await q.wait_for_timeout(1500)
            print('press', how, await q.evaluate("({selected: window.__simba.board.selected, targets: window.__simba.board.targets.length, interactive: window.__simba.board.interactive})"))
            await ctx.close()
        await b.close()
asyncio.run(main())
