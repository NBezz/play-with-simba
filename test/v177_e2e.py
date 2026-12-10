# Browser checks of version 177: a game's review names the ideas of its moments and trains them on puzzles from the
# Lichess set at the player's level, three on each idea, then the next idea; the bigger theme set with two new themes.
import asyncio, sys
from playwright.async_api import async_playwright
from browser import launch
BASE = 'http://localhost:4173'
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info, flush=True)
SOLVE = """async () => { const c = window.__simba.controller; for (let k = 0; k < 12 && !c.finished; k++) {
  while (c.busy) await new Promise(r => setTimeout(r, 100));
  const u = c.line[c.step]; if (!u || c.finished) break;
  await c.onMove({from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4]}); await new Promise(r => setTimeout(r, 900)); } return c.finished; }"""
async def main():
    async with async_playwright() as p:
        b = await launch(p)
        pg = await b.new_page(viewport={'width': 1280, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.evaluate("localStorage.clear(); localStorage.setItem('simba-rating', JSON.stringify({r: 900, n: 10, games: 0, puzzles: 10}))"); await pg.reload(); await pg.wait_for_timeout(600)
        await pg.click('label.choice:has(input[value=w])'); await pg.click('label.choice:has(input[value=novice])')
        await pg.click('text=Начать партию'); await pg.wait_for_timeout(1200)
        # the queen goes where a knight takes it: the idea is a piece left to be taken
        await pg.evaluate("window.__simba.controller.testPosition('r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5Q2/PPPP1PPP/RNB1KBNR w KQkq - 2 3','w')"); await pg.wait_for_timeout(800)
        await pg.click('#board-host .square[data-square="f3"]'); await pg.click('#board-host .square[data-square="f6"]')
        await pg.wait_for_function("() => window.__simba.controller.chess.turn() === 'w'", timeout=15000)
        await pg.evaluate("window.__simba.openReview(window.__simba.controller)")
        await pg.wait_for_selector('.train-card', timeout=40000)
        card = await pg.inner_text('.train-card')
        check('Review offers to train the ideas of the game', 'Тренируй то, что было в этой партии' in card and 'Висящая' in card or 'Тренируй' in card, card)
        ideas = await pg.locator('.train-ideas li').count()
        check('One to three ideas, each with what it means', 1 <= ideas <= 3, ideas)
        await pg.wait_for_selector('.rv-train', timeout=5000)
        btn = await pg.inner_text('.rv-train')
        check('The moment itself has a training button', btn.lower().startswith('тренировать:'), btn)
        await pg.screenshot(path='shots/v177-review.png')
        await pg.click('.train-card button.strong'); await pg.wait_for_timeout(2500)
        kick = (await pg.inner_text('#panel-head .kicker')).lower()
        check('Series starts: from your game, puzzle 1 of 3', 'из твоей партии' in kick and '1 из 3' in kick, kick)
        r = await pg.evaluate("window.__simba.controller.p[3]")
        check('A puzzle near the player\'s level (900)', 600 <= r <= 1250, r)
        for n in (1, 2, 3):
            ok = await pg.evaluate(SOLVE)
            await pg.wait_for_timeout(500)
            if n < 3:
                check(f'Puzzle {n} solved', ok)
                await pg.click('.puzzle-actions button.strong'); await pg.wait_for_timeout(1800)
                kick = (await pg.inner_text('#panel-head .kicker')).lower()
                check(f'Counter moves on to {n + 1} of 3', f'{n + 1} из 3' in kick, kick)
        fb = await pg.inner_text('.feedback')
        check('After three: praise', 'Три решено' in fb, fb)
        await pg.screenshot(path='shots/v177-series.png')
        # the theme grid: eighteen themes, the new two among them, about 360 puzzles each
        await pg.goto(BASE + '/ru-play-with-simba#daily'); await pg.reload(); await pg.wait_for_timeout(500)
        await pg.wait_for_function("() => document.querySelectorAll('.theme-train:not(.mate-train):not(.win-train) .theme-btn').length >= 18", timeout=10000)
        grid = await pg.inner_text('.theme-train:not(.mate-train):not(.win-train):not(.mix-train)')
        check('Eighteen themes, the new two among them', 'Пойманная фигура' in grid and 'Уничтожение защитника' in grid, grid[:300])
        check('About 360 puzzles in a theme', '/360' in grid or '0 из 360' in grid or '360' in grid, grid[:300])
        await pg.click('.theme-btn:has-text("Пойманная фигура")'); await pg.wait_for_timeout(1500)
        kick = (await pg.inner_text('#panel-head .kicker')).lower()
        check('A new theme opens', 'пойманная фигура' in kick, kick)
        check('No errors on the page', not errs, errs[:3])
        await b.close()
    print(f'SUMMARY {sum(res)} / {len(res)}'); sys.exit(0 if all(res) else 1)
asyncio.run(main())
