# Prints what the page does after a few key actions, to see where a browser differs (used in CI for WebKit).
from browser_preflight import require_gui
require_gui()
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
        # every pointer event and every call into the board, to see where a press is lost
        await pg.add_init_script('''window.__ev = []; const sqOf = e => (e.target && e.target.closest && e.target.closest('.square')) ? e.target.closest('.square').dataset.square : (e.target && e.target.tagName) + '.' + (e.target && (e.target.className.baseVal ?? e.target.className));
          for (const type of ['pointerdown', 'pointerup', 'pointercancel', 'click', 'touchstart', 'touchend'])
            addEventListener(type, e => window.__ev.push([type, sqOf(e), Math.round(e.clientX || 0), Math.round(e.clientY || 0), Math.round(scrollY), Math.round(performance.now())]), true);
          addEventListener('scroll', () => window.__ev.push(['scroll', '', 0, 0, Math.round(scrollY), Math.round(performance.now())]), true);
          const wait = () => { const b = window.__simba && window.__simba.board; if (!b) return setTimeout(wait, 50);
            const act = b.activate.bind(b); b.activate = sq => { window.__ev.push(['activate', sq, b.interactive ? 1 : 0, b.suppressClick ? 1 : 0, b.promo.hidden ? 1 : 0, Math.round(performance.now())]); return act(sq); }; };
          wait();''')
        EV = "() => { const e = window.__ev.splice(0); return e.filter(x => x[0] !== 'scroll').concat(e.filter(x => x[0] === 'scroll').slice(-2)); }"
        await pg.goto(BASE + '/ru-play-with-simba#position-1'); await pg.wait_for_timeout(400)
        await pg.wait_for_timeout(4000); print('lite mode:', await pg.evaluate("document.documentElement.dataset.lite || 'off'"), 'view3d:', await pg.evaluate("document.querySelector('#board-host').classList.contains('view-3d')"))
        print('m start', json.dumps(await pg.evaluate(B)), json.dumps(await pg.evaluate(EV)))
        await pg.click('#board-host .square[data-square="c5"]'); await pg.click('#board-host .square[data-square="b5"]')
        await pg.wait_for_timeout(900); print('m after wrong', json.dumps(await pg.evaluate(B)))
        await pg.wait_for_timeout(1200); print('m restored?', json.dumps(await pg.evaluate(B)))
        print('m events so far', json.dumps(await pg.evaluate(EV)))
        await pg.click('text=Подсказка'); await pg.click('text=Подсказка'); print('m hints', json.dumps(await pg.evaluate(B)), json.dumps(await pg.evaluate(EV)))
        await pg.click('#board-host .square[data-square="c3"]'); print('m c3 clicked', json.dumps(await pg.evaluate(B)), json.dumps(await pg.evaluate(EV)))
        await pg.wait_for_timeout(1500); print('m c3 later', json.dumps(await pg.evaluate(B)), json.dumps(await pg.evaluate(EV)))
        await pg.click('#board-host .square[data-square="b5"]'); await pg.wait_for_timeout(900)
        print('m b5 clicked', json.dumps(await pg.evaluate(B)), (await pg.inner_text('.feedback')).split(chr(10))[0][:60], json.dumps(await pg.evaluate(EV)))
        # the same press again after a pause, then by the button's click()
        await pg.click('#board-host .square[data-square="c3"]'); await pg.wait_for_timeout(1500); print('m c3 again', json.dumps(await pg.evaluate(B)), json.dumps(await pg.evaluate(EV)))
        await pg.evaluate("document.querySelector('#board-host .square[data-square=\"c3\"]').click()"); await pg.wait_for_timeout(500); print('m c3 by js', json.dumps(await pg.evaluate(B)), json.dumps(await pg.evaluate(EV)))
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
