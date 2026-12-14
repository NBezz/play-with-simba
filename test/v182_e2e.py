# Browser checks of version 182: the mini games in one window (home button and tab), «Цвет клетки», the town of the day.
import asyncio, sys
from playwright.async_api import async_playwright
from browser import launch
BASE = 'http://localhost:4173'
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info, flush=True)
C = "window.__simba.controller"
async def main():
    async with async_playwright() as p:
        b = await launch(p)
        for tag, vw, vh, lang in (('phone', 402, 874, 'ru'), ('desk', 1440, 900, 'he')):
            pg = await b.new_page(viewport={'width': vw, 'height': vh}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.clock.set_fixed_time('2026-12-10T10:00:00')
            await pg.goto(f'{BASE}/{lang}-play-with-simba'); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(700)
            check(f'{tag}: seven buttons on the home screen, the last for the mini games', await pg.evaluate("[...document.querySelectorAll('.start-buttons .start')].length") == 7 and await pg.evaluate("document.querySelector('.start-buttons .start:last-child').hasAttribute('data-minis')"))
            await pg.click('[data-minis]'); await pg.wait_for_selector('.mini-dialog')
            games = await pg.evaluate("[...document.querySelectorAll('.mini-dialog [data-mini]')].map(b => b.dataset.mini)")
            check(f'{tag}: the window lists both puzzles and four drills', games == ['stars', 'city', 'eye', 'mate', 'coord', 'color'], games)
            fits = await pg.evaluate("(() => { const r = document.querySelector('.mini-dialog').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; })()")
            check(f'{tag}: the window fits the screen', fits)
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
            check(f'{tag}: Escape closes it', await pg.locator('.mini-dialog').count() == 0)
            await pg.goto(f'{BASE}/{lang}-play-with-simba#daily'); await pg.wait_for_selector('[data-mode-tab=arcade]', state='visible', timeout=10000)
            await pg.click('[data-mode-tab=arcade]'); await pg.wait_for_selector('.mini-dialog')
            check(f'{tag}: the tab opens the same window', await pg.locator('.mini-dialog [data-mini]').count() == 6)
            # ---- the colour of a square
            await pg.click('.mini-dialog [data-mini=color]'); await pg.wait_for_selector('.arc-go', timeout=10000)
            check(f'{tag}: the window closes and the game opens', await pg.locator('.mini-dialog').count() == 0 and await pg.evaluate("location.hash") == '#arcade-color')
            await pg.click('.arc-go'); await pg.wait_for_function(f"{C}.running && {C}.want", timeout=8000)
            one = await pg.evaluate("new Set([...document.querySelectorAll('#board-host .square')].map(s => getComputedStyle(s).backgroundColor)).size")
            check(f'{tag}: the board is one colour', one == 1, one)
            ok = True
            for _ in range(5):
                sq = await pg.evaluate(f"{C}.want"); light = ('abcdefgh'.index(sq[0]) + int(sq[1])) % 2 == 0; r = await pg.evaluate(f"{C}.right")
                await pg.click('.arc-light' if light else '.arc-dark'); await pg.wait_for_function(f"{C}.right === {r + 1}", timeout=3000); await pg.wait_for_function(f"!{C}.locked", timeout=3000)
            check(f'{tag}: a1 is dark, h1 is light: five right answers', await pg.evaluate(f"{C}.right") == 5)
            sq = await pg.evaluate(f"{C}.want"); light = ('abcdefgh'.index(sq[0]) + int(sq[1])) % 2 == 0
            await pg.click('.arc-dark' if light else '.arc-light'); await pg.wait_for_timeout(250)
            note = await pg.inner_text('.arc-note'); shown = await pg.evaluate(f"document.querySelector('#board-host .square[data-square=\"{sq}\"]').hasAttribute('data-arc-show')")
            check(f'{tag}: a wrong answer names the colour and shows the square', sq in note and shown and await pg.evaluate(f"{C}.combo") == 0, [note, shown])
            # ---- the town of the day
            await pg.goto('about:blank'); await pg.goto(f'{BASE}/{lang}-play-with-simba#city'); await pg.wait_for_selector('.city-day-btn', timeout=15000)
            await pg.click('.city-day-btn'); await pg.wait_for_function(f"{C}.day === true", timeout=5000)
            lv = await pg.evaluate(f"[{C}.level.id, {C}.level.ch, location.hash]")
            check(f'{tag}: the town of the day opens', lv[0].startswith('D') and lv[1] == 'day' and lv[2] == '#city-day', lv)
            first = lv[0]
            await pg.evaluate(f"(() => {{ const c = {C}; for (const [i, kind] of c.level.answer) {{ c.sel = kind; c.press(i); }} }})()"); await pg.wait_for_function(f"{C}.done === true", timeout=5000)
            d = await pg.evaluate("JSON.parse(localStorage.getItem('simba-city')).day")
            check(f'{tag}: building it is kept with the date, three stars, one day in a row', d == {'run': 1, 'n': 1, 'date': '2026-12-10', 'stars': 3}, d)
            await pg.wait_for_timeout(600)
            btn = await pg.inner_text('.city-day-btn')
            check(f'{tag}: the menu shows it as built', '★★★' in btn, btn)
            await pg.evaluate(f"{C}.startTown()"); await pg.wait_for_timeout(300)
            check(f'{tag}: a house for the town: four in stock', await pg.evaluate(f"{C}.all.house") == 4)
            # the next day: another town, two days in a row; after a gap the run starts again
            await pg.clock.set_fixed_time('2026-12-11T10:00:00'); await pg.goto('about:blank'); await pg.goto(f'{BASE}/{lang}-play-with-simba#city-day'); await pg.wait_for_function(f"{C} && {C}.day === true", timeout=15000)
            nxt = await pg.evaluate(f"{C}.level.id")
            await pg.evaluate(f"(() => {{ const c = {C}; for (const [i, kind] of c.level.answer) {{ c.sel = kind; c.press(i); }} }})()"); await pg.wait_for_function(f"{C}.done === true", timeout=5000)
            d = await pg.evaluate("JSON.parse(localStorage.getItem('simba-city')).day")
            check(f'{tag}: the next day brings another town and two days in a row', nxt != first and d['run'] == 2 and d['n'] == 2, [first, nxt, d])
            await pg.clock.set_fixed_time('2026-12-14T10:00:00'); await pg.goto('about:blank'); await pg.goto(f'{BASE}/{lang}-play-with-simba#city-day'); await pg.wait_for_function(f"{C} && {C}.day === true", timeout=15000)
            await pg.evaluate(f"(() => {{ const c = {C}; for (const [i, kind] of c.level.answer) {{ c.sel = kind; c.press(i); }} }})()"); await pg.wait_for_function(f"{C}.done === true", timeout=5000)
            d = await pg.evaluate("JSON.parse(localStorage.getItem('simba-city')).day")
            check(f'{tag}: after a gap the run starts again', d['run'] == 1 and d['n'] == 3, d)
            check(f'{tag}: no errors on the page', not errs, errs[:3])
            await pg.close()
        await b.close()
    print(f'SUMMARY {sum(res)} / {len(res)}'); sys.exit(0 if all(res) else 1)
asyncio.run(main())
