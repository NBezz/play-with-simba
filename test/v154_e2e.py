# Browser checks of the version 154 polish.
import asyncio, sys
from playwright.async_api import async_playwright
from browser import launch
BASE = 'http://localhost:4173'
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info)
async def sq(pg, a, b):
    await pg.click(f'#board-host .square[data-square="{a}"]'); await pg.click(f'#board-host .square[data-square="{b}"]')
async def main():
    async with async_playwright() as p:
        b = await launch(p)
        pg = await b.new_page(viewport={'width': 1280, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(700)
        check('The page runs its own language script', await pg.evaluate("[...document.scripts].some(s => /app-ru\\.js/.test(s.src))") and int(await pg.evaluate("window.__simba.version")) >= 154)
        check('Slider scale names the levels', 'разрядник' in await pg.inner_text('.ladder-scale'))
        # the clock waits while the tab is hidden
        await pg.click('label.choice:has(input[name=clock][value="5+3"])'); await pg.click('label.choice:has(input[value=novice])'); await pg.click('text=Начать партию'); await pg.wait_for_timeout(1200)
        await sq(pg, 'e2', 'e4')
        await pg.wait_for_function("() => window.__simba.controller.clock.run === 'w'", timeout=15000)
        await pg.evaluate("(() => { Object.defineProperty(document, 'hidden', {configurable: true, get: () => true}); document.dispatchEvent(new Event('visibilitychange')); })()")
        held = await pg.evaluate("({run: window.__simba.controller.clock.run, held: window.__simba.controller.clock.held, w: window.__simba.controller.clock.w})")
        await pg.wait_for_timeout(1200)
        still = await pg.evaluate("window.__simba.controller.clockLeft('w')")
        check('Hidden tab: the clock stands', held['run'] is None and held['held'] == 'w' and still == held['w'], [held, still])
        await pg.evaluate("(() => { Object.defineProperty(document, 'hidden', {configurable: true, get: () => false}); document.dispatchEvent(new Event('visibilitychange')); })()")
        check('Back on screen: it runs again', await pg.evaluate("window.__simba.controller.clock.run") == 'w')
        # the coach's own opening: written, turned into a link, opened by a pupil
        await pg.goto(BASE + '/ru-play-with-simba#rep-italian'); await pg.reload(); await pg.wait_for_timeout(1200)
        await pg.click('.rep-menu details summary')
        await pg.fill('.rep-menu input[aria-label="Название дебюта"]', 'Испанская для группы'); await pg.fill('.rep-menu textarea', '1. e4 e5 2. Кf3 Кc6 3. Сb5 a6 4. Сa4 Кf6\n1. e4 e5 2. Nf3 Nf6 3. Nxe5 d6')
        await pg.click('.rep-menu button:has-text("Создать дебют")'); await pg.wait_for_timeout(1200)
        check('Own opening opens in the trainer', 'Испанская для группы' in await pg.inner_text('.question') and await pg.evaluate("window.__simba.controller.rep.lines.length") == 2)
        await pg.click('.rep-menu details summary'); await pg.wait_for_function("() => /#rep=[zj]/.test(document.querySelector('.rep-menu details input[readonly]').value)", timeout=5000)
        link = await pg.input_value('.rep-menu details input[readonly]')
        pupil = await b.new_page(viewport={'width': 390, 'height': 844}); pupil.on('pageerror', lambda e: errs.append(str(e)))
        await pupil.goto(link); await pupil.click('[data-rep-add]'); await pupil.wait_for_function("() => window.__simba && window.__simba.controller && window.__simba.controller.rep && window.__simba.controller.rep.custom", timeout=10000)
        check('Pupil gets the coach\'s opening as his own', 'Испанская для группы' in await pupil.inner_text('.question') and (await pupil.evaluate("JSON.parse(localStorage.getItem('simba-rep')).chosen")).startswith('c'))
        await pupil.close()
        # the group table: sorting, a stale row, the change in rating
        await pg.goto(BASE + '/ru-play-with-simba#coach'); await pg.reload(); await pg.wait_for_timeout(1000)
        await pg.evaluate("localStorage.setItem('simba-group', JSON.stringify([{name: 'Аня', x: {k: 'report', d: '2026-11-01', r: 900, rd: 100, w: {hw: 2, clean: 1}, g: {}, e: {}, rep: 0}}, {name: 'Боря', x: {k: 'report', d: new Date().toISOString().slice(0, 10), r: 1100, rd: 80, w: {hw: 9, clean: 5}, g: {}, e: {}, rep: 2}, prev: {d: '2026-11-20', r: 1050}}]))")
        check('Coach page gathers the tools and shows the version', await pg.locator('.panel-head .coach-tools button').count() == 4 and ('Версия ' + await pg.evaluate("window.__simba.version")) in await pg.inner_text('.coach-all'))
        await pg.click('.coach-tools button >> nth=0'); await pg.wait_for_selector('.group-table tbody tr')
        rows = await pg.evaluate("[...document.querySelectorAll('.group-table tbody tr')].map(r => r.className + '|' + r.innerText.replace(/\\s+/g, ' '))")
        check('Stale row marked, rating change shown', rows[0].startswith('stale|') and 'больше недели' in rows[0] and '▲ +50' in rows[1], rows)
        await pg.click('.group-table th button:has-text("Рейтинг")'); await pg.wait_for_timeout(200)
        first = await pg.inner_text('.group-table tbody tr >> nth=0')
        check('Sorted by rating, highest first', 'Боря' in first, first)
        await pg.screenshot(path='shots/v154-group.png')
        check('No page errors', not errs, errs[:3])
        await b.close()
    print(f'{sum(res)}/{len(res)} passed')
    return all(res)
sys.exit(0 if asyncio.run(main()) else 1)
