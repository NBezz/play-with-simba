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
        # finish the won game: listed on the daily screen, played against a Simba who does not resign
        await pg.goto(BASE + '/ru-play-with-simba#daily'); await pg.wait_for_selector('.win-train', timeout=10000)
        check('Six won positions offered', await pg.locator('.win-train .theme-btn').count() == 6)
        await pg.click('.win-train .theme-btn >> nth=0'); await pg.wait_for_timeout(1500)
        st = await pg.evaluate("({fen: window.__simba.controller.chess.fen(), level: window.__simba.controller.level, win: window.__simba.controller.from.win})")
        check('Starts from the position against the Experienced level', st['fen'].startswith('6k1/5pp1/7p/') and st['level'] == 'expert' and st['win'] == 'queen', st)
        # mate delivered: K+Q position one move from mate
        await pg.evaluate("window.__simba.controller.chess.load('7k/8/5K2/8/8/8/8/6Q1 w - - 0 1'); window.__simba.board.set({chess: window.__simba.controller.chess}); window.__simba.controller.update()"); await pg.wait_for_timeout(600)
        await sq(pg, 'g1', 'g7'); await pg.wait_for_timeout(1500)
        done = await pg.evaluate("JSON.parse(localStorage.getItem('simba-wins') || '{}')")
        over = await pg.evaluate("window.__simba.controller.over")
        check('Mate recorded as the result', done.get('done', {}).get('queen') == 1 and 'Победа доведена' in (over or ''), [done, over])
        # stalemate is named for what it is
        await pg.goto(BASE + '/ru-play-with-simba#daily'); await pg.wait_for_selector('.win-train', timeout=10000)
        check('Result shown on the button', 'мат за 1' in (await pg.inner_text('.win-train .theme-btn >> nth=0')).lower())
        await pg.click('.win-train .theme-btn >> nth=1'); await pg.wait_for_timeout(1500)
        await pg.evaluate("window.__simba.controller.chess.load('7k/8/5K2/6Q1/8/8/8/8 w - - 0 1'); window.__simba.board.set({chess: window.__simba.controller.chess}); window.__simba.controller.update()"); await pg.wait_for_timeout(600)
        await sq(pg, 'g5', 'g6'); await pg.wait_for_timeout(1200)
        over = await pg.evaluate("window.__simba.controller.over")
        check('Stalemate explained, nothing recorded', 'Пат: ничья в выигранной позиции' in (over or '') and 'rook' not in (await pg.evaluate("JSON.parse(localStorage.getItem('simba-wins')).done")), over)
        # a game the player was winning and lost goes to the trainer from the review
        await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.wait_for_timeout(500)
        await pg.click('label.choice:has(input[value=w])'); await pg.click('label.choice:has(input[value=novice])'); await pg.click('text=Начать партию'); await pg.wait_for_timeout(1000)
        await pg.evaluate("window.__simba.controller.testPosition('6k1/5pp1/7p/8/8/8/5PPP/3Q2K1 w - - 0 1','w')"); await pg.wait_for_timeout(300)
        await pg.evaluate("(() => { const c = window.__simba.controller.chess; for (const m of ['Qd7', 'Kh7', 'Qxf7', 'Kh8', 'Qf6', 'gxf6']) c.move(m); window.__simba.openReview(window.__simba.controller); })()")
        await pg.wait_for_selector('.win-card', timeout=40000)
        check('Review offers to play the won position again', 'Здесь ты выигрывал' in await pg.inner_text('.win-card'))
        own = await pg.evaluate("JSON.parse(localStorage.getItem('simba-wins')).own.length")
        check('Kept for the trainer', own == 1, own)
        # the opening repertoire: a coach's link makes the opening the pupil's own; lines are played from memory
        await pg.goto(BASE + '/ru-play-with-simba#rep=italian'); await pg.reload(); await pg.wait_for_timeout(1200)
        check('Coach link chooses the opening', await pg.evaluate("JSON.parse(localStorage.getItem('simba-rep')).chosen") == 'italian' and 'Итальянская партия' in await pg.inner_text('.question'))
        await sq(pg, 'd2', 'd4'); await pg.wait_for_timeout(500)
        check('A move outside the line is turned back', 'играют другой ход' in await pg.inner_text('.feedback'))
        await pg.wait_for_function("() => window.__simba.controller.busy === false", timeout=6000)
        for a, c in [('e2', 'e4'), ('g1', 'f3'), ('f1', 'c4'), ('c2', 'c3'), ('d2', 'd3'), ('e1', 'g1')]:
            await pg.wait_for_function("() => window.__simba.controller.busy === false && window.__simba.controller.chess.turn() === 'w'", timeout=6000)
            await sq(pg, a, c)
        await pg.wait_for_function("() => window.__simba.controller.done === true", timeout=8000)
        rec = await pg.evaluate("JSON.parse(localStorage.getItem('simba-rep')).lines['italian:0']")
        check('Line done with one slip: comes back tomorrow', rec['box'] == 0 and 'Завтра повтори' in await pg.inner_text('.feedback'), rec)
        # in a real game Simba follows the pupil's opening
        await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.wait_for_timeout(500)
        await pg.click('label.choice:has(input[value=w])'); await pg.click('label.choice:has(input[value=club])'); await pg.click('text=Начать партию'); await pg.wait_for_timeout(1000)
        for a, c, want in [('e2', 'e4', 'e5'), ('g1', 'f3', 'Nc6')]:
            await pg.wait_for_function("() => window.__simba.board.interactive === true", timeout=8000)
            n = await pg.evaluate("window.__simba.controller.chess.history().length")
            await sq(pg, a, c)
            await pg.wait_for_function(f"() => window.__simba.controller.chess.history().length >= {n + 2}", timeout=15000)
            last = await pg.evaluate("window.__simba.controller.chess.history().at(-1)")
            check(f'Simba plays the line: {want}', last == want, last)
        # the strength ladder: the slider picks the rating of the human-like Simba and the matching card
        await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.wait_for_timeout(600)
        await pg.evaluate("(() => { const r = document.querySelector('input[name=humanRange]'); r.value = 1450; r.dispatchEvent(new Event('input', {bubbles: true})); })()")
        check('Slider selects the Club card', await pg.is_checked('input[name=level][value=club]') and await pg.inner_text('.ladder-value') == '1450')
        await pg.uncheck('input[name=adaptive]'); await pg.click('text=Начать партию'); await pg.wait_for_timeout(1000)
        st = await pg.evaluate("({h: window.__simba.controller.settings.human, meta: document.querySelector('.panel-head .meta').textContent})")
        check('Game starts at 1450', st['h'] == 1450 and '1450' in st['meta'], st)
        await pg.evaluate("window.__simba.controller.testPosition('r3k2r/1pp2ppp/p1n1bn2/4p3/2B1P1q1/2NP1N2/PPP2PPP/R2QK2R w KQkq - 2 11','w')"); await pg.wait_for_timeout(400)
        await pg.evaluate("(() => { window.__askLog = []; const a = window.__simba.bot.ask.bind(window.__simba.bot); window.__simba.bot.ask = (...x) => { window.__askLog.push(x[3]); return a(...x); }; })()")
        await sq(pg, 'h2', 'h3'); await pg.wait_for_function("() => window.__askLog.length > 0", timeout=8000)
        check('Simba is asked to play like 1450', (await pg.evaluate("window.__askLog[0]")) == {'human': 1450})
        check('No page errors', not errs, errs[:3])
        await b.close()
    print(f'{sum(res)}/{len(res)} passed')
    return all(res)
sys.exit(0 if asyncio.run(main()) else 1)
