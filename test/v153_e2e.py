# Browser checks of version 153 features outside the course: explanations in words, and what follows.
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
        await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(600)
        await pg.click('label.choice:has(input[value=w])'); await pg.click('label.choice:has(input[value=novice])'); await pg.click('text=Начать партию'); await pg.wait_for_timeout(1200)
        # the hint says why: a knight fork of king and rook
        await pg.evaluate("window.__simba.controller.testPosition('r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1','w')"); await pg.wait_for_timeout(600)
        await pg.click('button:has-text("Совет Симбы")')
        await pg.wait_for_function("() => document.querySelector('.hint-why') && document.querySelector('.hint-why').textContent.length > 5", timeout=15000)
        why = await pg.inner_text('.hint-why')
        check('Hint explained in words', 'вилка' in why and 'короля' in why and 'ладью' in why, why)
        await sq(pg, 'b5', 'c7'); await pg.wait_for_timeout(300)
        check('Explanation cleared after the move', (await pg.inner_text('.hint-why')).strip() == '')
        # the review explains both the mistake and the better move
        await pg.evaluate("window.__simba.controller.testPosition('rnbqkbnr/pppp1ppp/8/4p3/4P3/5Q2/PPPP1PPP/RNB1KBNR w KQkq - 0 1','w')"); await pg.wait_for_timeout(500)
        await pg.evaluate("(() => { const c = window.__simba.controller.chess; c.move('Qf6'); c.move('Nxf6'); window.__simba.openReview(window.__simba.controller); })()")
        await pg.wait_for_selector('.rv-why.bad', timeout=40000)
        bad = await pg.inner_text('.rv-why.bad')
        check('Review: the mistake in words', 'под ударом остаётся ферзь' in bad and 'f6' in bad, bad)
        # homework: the idea of the coach's move
        await pg.goto(BASE + '/ru-play-with-simba#hw-2026-11-24'); await pg.reload(); await pg.wait_for_timeout(1200)
        await pg.click('button:has-text("Показать решение")')
        await pg.wait_for_function("() => window.__simba.controller.done === true", timeout=30000)
        idea = await pg.inner_text('.feedback')
        check('Homework: the fork named', 'вилка' in idea.lower(), idea)
        await pg.screenshot(path='shots/v153-explain.png')
        check('No page errors', not errs, errs[:3])
        await b.close()
    print(f'{sum(res)}/{len(res)} passed')
    return all(res)
sys.exit(0 if asyncio.run(main()) else 1)
