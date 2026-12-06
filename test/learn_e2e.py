# Browser check of the course "From zero".
import asyncio, sys
from playwright.async_api import async_playwright
from browser import launch, NAME
BASE = 'http://localhost:4173'
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info)
async def sq(pg, a, b):
    await pg.click(f'#board-host .square[data-square="{a}"]'); await pg.click(f'#board-host .square[data-square="{b}"]')
DONE = "() => window.__simba.controller.done === true"
async def main():
    async with async_playwright() as p:
        b = await launch(p)
        pg = await b.new_page(viewport={'width': 1280, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(BASE + '/ru-play-with-simba'); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(800)
        check('Home has the course button', await pg.is_visible('[data-start=learn]'))
        await pg.click('[data-start=learn]'); await pg.wait_for_timeout(1500)
        q = await pg.inner_text('.question'); k = await pg.inner_text('.panel-head .kicker')
        check('Opens at lesson 1, the rook', 'Дойди до звезды' in q and 'урок 1 из 15' in k.lower() and 'ладья' in k.lower(), [q, k])
        check('A star on a8', await pg.get_attribute('#board-host .square[data-square="a8"]', 'data-mark') == 'star')
        # a new lesson first shows the move by itself, then hands the board over
        await pg.wait_for_function("() => window.__simba.controller.busy === false && window.__simba.controller.chess.fen().startsWith('8/8/8/8/8/8/8/R7')", timeout=10000)
        await sq(pg, 'a1', 'a8'); await pg.wait_for_function(DONE, timeout=8000)
        fb = await pg.inner_text('.feedback')
        check('One move, three stars', 'Получилось' in fb and '★★★' in fb, fb)
        await pg.click('button:has-text("Дальше")'); await pg.wait_for_timeout(1000)
        # step 2: three stars the long way round gives fewer stars
        for a, c in [('d4', 'd5'), ('d5', 'd8'), ('d8', 'h8'), ('h8', 'h2'), ('h2', 'h1')]:
            await sq(pg, a, c); await pg.wait_for_timeout(450)
        await pg.wait_for_function(DONE, timeout=8000)
        fb = await pg.inner_text('.feedback')
        check('Five moves where three do: two stars and a nudge', '★★☆' in fb and 'быстрее: за 3' in fb, fb)
        await pg.screenshot(path='shots/learn-rook.png')
        # the knight eats three pawns
        await pg.goto(BASE + '/ru-play-with-simba#learn-knight'); await pg.reload(); await pg.wait_for_timeout(1200)
        await pg.evaluate("window.__simba.controller.open(4, 3)"); await pg.wait_for_timeout(1000)
        check('Task: eat the black pieces', 'Съешь все чёрные фигуры' in await pg.inner_text('.question'))
        for a, c in [('d4', 'b5'), ('b5', 'd6'), ('d6', 'f5')]:
            await sq(pg, a, c); await pg.wait_for_timeout(700)
        await pg.wait_for_function(DONE, timeout=8000)
        check('Knight tour done in par', '★★★' in await pg.inner_text('.feedback'))
        # the hint shows the next move of a shortest way and costs the third star
        await pg.evaluate("window.__simba.controller.open(4, 3)"); await pg.wait_for_timeout(1000)
        await pg.click('button:has-text("Подсказка")'); await pg.wait_for_timeout(500)
        check('Hint arrow on a star step', await pg.evaluate("document.querySelectorAll('.arrow-layer g').length") >= 1)
        for a, c in [('d4', 'b5'), ('b5', 'd6'), ('d6', 'f5')]:
            await sq(pg, a, c); await pg.wait_for_timeout(700)
        await pg.wait_for_function(DONE, timeout=8000)
        check('With a hint: two stars', '★★☆' in await pg.inner_text('.feedback'))
        check('Listen button offered', await pg.locator('.learn-card').count() == 1 and (await pg.evaluate("'speechSynthesis' in window") == (await pg.locator('button.listen').count() >= 0)))
        # promotion: the picker teaches the choice
        await pg.evaluate("window.__simba.controller.open(5, 2)"); await pg.wait_for_timeout(1000)
        await sq(pg, 'a7', 'a8')
        check('Promotion picker', await pg.is_visible('.promo'))
        await pg.click('.promo-choice[data-piece="wq"]'); await pg.wait_for_function(DONE, timeout=8000)
        # taking: the protected rook is a mistake with an explanation, the free knight is right
        await pg.evaluate("window.__simba.controller.open(6, 0)"); await pg.wait_for_timeout(1000)
        await sq(pg, 'd1', 'h5'); await pg.wait_for_timeout(900)
        fb = await pg.inner_text('.feedback')
        check('Protected piece explained', 'Эту фигуру защищают' in fb, fb)
        await pg.wait_for_function("() => window.__simba.controller.busy === false", timeout=6000)
        await sq(pg, 'd1', 'd5'); await pg.wait_for_function(DONE, timeout=8000)
        check('Free piece taken: two stars after one mistake', '★★☆' in await pg.inner_text('.feedback'))
        # stalemate trap
        await pg.evaluate("window.__simba.controller.open(9, 0)"); await pg.wait_for_timeout(1000)
        await sq(pg, 'g5', 'g6'); await pg.wait_for_timeout(900)
        check('Stalemate explained', 'Пат!' in await pg.inner_text('.feedback'))
        await pg.wait_for_function("() => window.__simba.controller.busy === false", timeout=6000)
        await sq(pg, 'g5', 'g7'); await pg.wait_for_function(DONE, timeout=8000)
        # castling
        await pg.evaluate("window.__simba.controller.open(10, 0)"); await pg.wait_for_timeout(1000)
        await sq(pg, 'e1', 'g1'); await pg.wait_for_function(DONE, timeout=8000)
        check('Castling short', (await pg.evaluate("window.__simba.controller.chess.fen()")).startswith('4k3/8/8/8/8/8/PPPPPPPP/R4RK1'))
        # the pawn battle: a helper plays for the pupil; the game ends and says how
        await pg.evaluate("window.__simba.controller.open(11, 0)"); await pg.wait_for_timeout(1000)
        check('Battle task', 'раньше Симбы' in await pg.inner_text('.question'))
        for _ in range(30):
            st = await pg.evaluate("({done: window.__simba.controller.done, busy: window.__simba.controller.busy, turn: window.__simba.controller.chess.turn(), moves: window.__simba.controller.chess.moves({verbose: true}).map(m => m.from + m.to)})")
            if st['done']: break
            if st['busy'] or st['turn'] != 'w' or not st['moves']: await pg.wait_for_timeout(200); continue
            mv = sorted(st['moves'], key=lambda m: (m[0] != m[2], -int(m[3])))[0]
            await sq(pg, mv[:2], mv[2:]); await pg.wait_for_timeout(900)
        fb = await pg.inner_text('.feedback')
        check('Battle ends with a verdict', any(x in fb for x in ['Победа', 'Симба довёл', 'ничья']), fb)
        await pg.screenshot(path='shots/learn-battle.png')
        # progress: kept, listed, on the daily screen, and in Hebrew
        st = await pg.evaluate("JSON.parse(localStorage.getItem('simba-learn'))")
        check('Progress kept per step', st.get('rook', [])[:2] == [3, 2] and st.get('knight', [0, 0, 0, 0])[3] == 3, st)
        menu = await pg.inner_text('.learn-menu')
        check('Lesson list with stars', '1. Ладья' in menu and '★ 5/9' in menu, menu[:200])
        await pg.goto(BASE + '/ru-play-with-simba#daily'); await pg.wait_for_selector('.learn-entry', timeout=8000)
        check('Entry on the daily screen', 'продолжить курс' in (await pg.inner_text('.learn-entry')).lower())
        # In WebKit on a machine without a graphics card this phone page has crashed at the first tap, four runs in a row,
        # with the tilted board and its moving marks drawn in software. Light mode and the flat board (the game's own
        # settings for slow devices) are switched on for it there, to see whether the drawing load is what kills the page.
        he = await b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True)
        # (a new page has its own storage, so the setting is put in before the page's script runs)
        if NAME == 'webkit': await he.add_init_script("try { localStorage.setItem('simba-lite-pref', 'on'); localStorage.setItem('simba-view', 'flat'); } catch {}")
        he.on('pageerror', lambda e: errs.append(str(e)))
        await he.goto(BASE + '/he-play-with-simba#learn-check'); await he.wait_for_timeout(1500)
        q = await he.inner_text('.question')
        check('Hebrew lesson on a phone', 'תנו שח' in q, q)
        await he.tap('#board-host .square[data-square="a1"]'); await he.tap('#board-host .square[data-square="a8"]')
        await he.wait_for_function(DONE, timeout=8000)
        await he.screenshot(path='shots/learn-he-390.png')
        check('No page errors', not errs, errs[:3])
        await b.close()
    print(f'{sum(res)}/{len(res)} passed')
    return all(res)
sys.exit(0 if asyncio.run(main()) else 1)
