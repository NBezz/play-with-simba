# Browser check of moving progress between two devices (two separate browser profiles).
import asyncio, sys
from playwright.async_api import async_playwright
from browser import launch, NAME
BASE = 'http://localhost:4173'
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info)
A = {'simba-hw': {'2026-10-27': {'r': {'0': 's', '1': 's', '2': 'm'}, 'tm': {}}, '2026-11-03': {'r': {'0': 's'}, 'tm': {}}}, 'simba-badges': ['firstWin', 'master'], 'simba-rating': {'r': 1040, 'n': 20, 'games': 10, 'puzzles': 10}}
B = {'simba-hw': {'2026-10-27': {'r': {'0': 'm', '4': 's'}, 'tm': {}}}, 'simba-badges': ['firstWin'], 'simba-rating': {'r': 900, 'n': 2, 'games': 2, 'puzzles': 0}}
SET = "d => { localStorage.clear(); for (const [k, v] of Object.entries(d)) localStorage.setItem(k, JSON.stringify(v)); }"
COUNT = "() => Object.values(JSON.parse(localStorage.getItem('simba-hw') || '{}')).reduce((n, r) => n + Object.values(r.r).filter(x => x === 's' || x === 'm').length, 0)"
async def main():
    async with async_playwright() as p:
        b = await launch(p)
        ctx_a = await b.new_context(viewport={'width': 1280, 'height': 900})
        a = await ctx_a.new_page(); errs = []; a.on('pageerror', lambda e: errs.append(str(e)))
        await a.goto(BASE + '/ru-play-with-simba'); await a.evaluate(SET, A)
        await a.goto(BASE + '/ru-play-with-simba#hw-2026-10-27'); await a.reload(); await a.wait_for_timeout(1500)
        await a.click('.hw-sync-box summary')
        await a.wait_for_selector('.hw-sync input', timeout=8000)
        link = await a.input_value('.hw-sync input')
        qr = await a.locator('.sync-qr svg').count()
        check('Device A: a link and a QR code', '#sync=z' in link and qr == 1, link[:80])
        # device B: another profile with its own progress
        ctx_b = await b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True)
        bp = await ctx_b.new_page(); bp.on('pageerror', lambda e: errs.append(str(e)))
        await bp.goto(BASE + '/ru-play-with-simba'); await bp.evaluate(SET, B)
        await bp.goto(link)
        await bp.wait_for_selector('dialog.sync-dialog', timeout=8000)
        text = await bp.inner_text('dialog.sync-dialog')
        check('Device B: asks first and says what comes', 'позиций из заданий 4' in text and 'наград 2' in text and 'рейтинг 1040' in text and 'Ничего не потеряется' in text, text)
        check('The code leaves the address', '#sync' not in bp.url, bp.url)
        await bp.screenshot(path='shots/sync-dialog-390.png')
        await bp.click('dialog.sync-dialog button.strong'); await bp.wait_for_timeout(800)
        n = await bp.evaluate(COUNT)
        st = await bp.evaluate("({r: JSON.parse(localStorage.getItem('simba-rating')).r, b: JSON.parse(localStorage.getItem('simba-badges')).length, s: JSON.parse(localStorage.getItem('simba-hw'))['2026-10-27'].r['0']})")
        check('Merged: both devices, the better result', n == 5 and st == {'r': 1040, 'b': 2, 's': 's'}, [n, st])
        diary = await bp.inner_text('.hw-diary')
        check('Diary updated at once', 'Решено позиций: 5' in diary, diary[:120])
        # cancel keeps everything; a broken link says so
        await bp.evaluate(SET, B); await bp.goto(link); await bp.wait_for_selector('dialog.sync-dialog', timeout=8000)
        await bp.click('dialog.sync-dialog button:not(.strong)'); await bp.wait_for_timeout(300)
        check('Not now changes nothing', await bp.evaluate(COUNT) == 2 and await bp.locator('dialog.sync-dialog').count() == 0)
        await bp.goto(BASE + '/ru-play-with-simba#sync=zAAAA'); await bp.wait_for_timeout(1500)
        bn = await bp.inner_text('.mission-banner') if await bp.locator('.mission-banner').count() else ''
        check('Broken link reported', 'повреждена' in bn, bn)
        for lg in ['', 'he-', 'fr-']:
            pg = await ctx_a.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(BASE + f'/{lg}play-with-simba{link[link.index("#"):]}'); await pg.wait_for_timeout(1500)
            check(f'{lg or "en-"}: the question in its language', await pg.locator('dialog.sync-dialog').count() == 1)
            await pg.close()
        check('No page errors', not errs, errs)
        await b.close()
    print(f'{sum(res)}/{len(res)} passed')
asyncio.run(main())
sys.exit(0 if all(res) else 1)
