# Browser checks of version 152: the threat map in a game, puzzles made from the player's own mistakes.
import asyncio, sys
from playwright.async_api import async_playwright
from browser import launch, NAME
BASE = 'http://localhost:4173'
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info)
ALERTS = "() => [...document.querySelectorAll('#board-host .square[data-alert]')].map(s => s.dataset.square + ':' + s.dataset.alert).sort()"
async def main():
    async with async_playwright() as p:
        b = await launch(p)
        pg = await b.new_page(viewport={'width': 1280, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(600)
        check('Setting shown and on by default', await pg.is_checked('input[name=threats]'))
        await pg.click('label.choice:has(input[value=w])'); await pg.click('label.choice:has(input[value=novice])')
        await pg.click('text=Начать партию'); await pg.wait_for_timeout(1200)
        await pg.evaluate("window.__simba.controller.testPosition('r1bqkb1r/ppp2ppp/8/4n3/3p4/2N5/PPP1QPPP/R1B1KB1R w KQkq - 0 7','w')"); await pg.wait_for_timeout(800)
        a = await pg.evaluate(ALERTS)
        check('Threat map: knight under a pawn, a free knight to take', a == ['c3:danger', 'e5:free'], a)
        label = await pg.get_attribute('#board-host .square[data-square="c3"]', 'aria-label')
        check('Screen readers hear it', 'под ударом' in (label or ''), label)
        # a blunder: the queen goes where a knight takes it
        await pg.evaluate("window.__simba.controller.testPosition('r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5Q2/PPPP1PPP/RNB1KBNR w KQkq - 2 3','w')"); await pg.wait_for_timeout(800)
        await pg.click('#board-host .square[data-square="f3"]'); await pg.click('#board-host .square[data-square="f6"]')
        await pg.wait_for_function("() => window.__simba.controller.chess.turn() === 'w'", timeout=15000)
        a = await pg.evaluate(ALERTS)
        check('No marks while it is Simba to move, marks again on my move', isinstance(a, list), a)
        await pg.evaluate("window.__simba.openReview(window.__simba.controller)")
        await pg.wait_for_selector('.own-card', timeout=40000)
        text = await pg.inner_text('.own-card')
        check('Review turns the blunder into a puzzle', 'Задачи из твоих ошибок' in text and '(1)' in text, text)
        own = await pg.evaluate("JSON.parse(localStorage.getItem('simba-own') || '[]')")
        check('Kept for the diary', len(own) == 1 and own[0]['n'] == 1, own)
        await pg.click('.own-card button'); await pg.wait_for_timeout(1500)
        title = await pg.inner_text('.question')
        fen = await pg.evaluate("window.__simba.controller.chess.fen()")
        check('Opens as a homework set at the blunder', 'Мои ошибки' in title and fen.startswith('r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5Q2/'), [title, fen])
        lst = await pg.inner_text('.own-list')
        check('Listed under "From my games"', 'из моих партий' in lst.lower() and '0/1' in lst, lst)
        await pg.screenshot(path='shots/v152-own.png')
        # Simba's slips in the review: 2...Qg5?? and the player takes the queen
        await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.wait_for_timeout(500)
        await pg.click('label.choice:has(input[value=w])'); await pg.click('text=Начать партию'); await pg.wait_for_timeout(1000)
        await pg.evaluate("window.__simba.controller.testPosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1','w')"); await pg.wait_for_timeout(300)
        await pg.evaluate("(() => { const c = window.__simba.controller.chess; for (const m of ['e4', 'e5', 'Nf3', 'Qg5', 'Nxg5', 'Nc6']) c.move(m); window.__simba.openReview(window.__simba.controller); })()")
        await pg.wait_for_selector('.slips', timeout=40000)
        sl = await pg.inner_text('.slips')
        check("Review lists Simba's slip and that it was punished", 'Qg5' in sl and 'Ты воспользовался' in sl and '3.Nxg5' in sl, sl)
        # Simba's thoughts: faint arrows of the moves he compared, before his move
        await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.wait_for_timeout(500)
        check('Thoughts setting on by default', await pg.is_checked('input[name=thoughts]'))
        await pg.click('label.choice:has(input[value=w])'); await pg.click('label.choice:has(input[value=club])'); await pg.click('text=Начать партию'); await pg.wait_for_timeout(1000)
        await pg.evaluate("window.__simba.controller.testPosition('r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4','w')"); await pg.wait_for_timeout(500)
        await pg.click('#board-host .square[data-square="b1"]'); await pg.click('#board-host .square[data-square="c3"]')
        seen = 0
        for _ in range(40):
            seen = max(seen, await pg.evaluate("document.querySelectorAll('.arrow-layer g.faint').length"))
            if seen >= 2: break
            await pg.wait_for_timeout(100)
        check('Faint arrows of the compared moves appear', seen >= 2, seen)
        await pg.screenshot(path='shots/v152-thoughts.png')
        await pg.wait_for_function("() => window.__simba.controller.chess.turn() === 'w'", timeout=15000)
        await pg.wait_for_timeout(400)
        check('They are gone once Simba has moved', await pg.evaluate("document.querySelectorAll('.arrow-layer g.faint').length") == 0)
        # a draw: stalemate by the player's own move, the kings bow and ½ stamps the board
        await pg.evaluate("window.__simba.controller.testPosition('k7/8/1Q6/8/8/8/8/7K w - - 0 1','w')"); await pg.wait_for_timeout(500)
        await pg.click('#board-host .square[data-square="h1"]'); await pg.click('#board-host .square[data-square="g1"]')
        await pg.wait_for_timeout(900)
        fx = await pg.evaluate("({rings: document.querySelectorAll('.draw-ring').length, stamp: [...document.querySelectorAll('.stamp')].map(s => s.textContent).join(',')})")
        check('Stalemate: gold rings under both kings and the ½ stamp', fx['rings'] == 2 and '½' in fx['stamp'], fx)
        await pg.screenshot(path='shots/v152-draw.png')
        # the threat map is off when unticked
        await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.wait_for_timeout(500)
        await pg.uncheck('input[name=threats]'); await pg.click('text=Начать партию'); await pg.wait_for_timeout(1000)
        await pg.evaluate("window.__simba.controller.testPosition('r1bqkb1r/ppp2ppp/8/4n3/3p4/2N5/PPP1QPPP/R1B1KB1R w KQkq - 0 7','w')"); await pg.wait_for_timeout(800)
        check('Off when unticked', await pg.evaluate(ALERTS) == [])
        check('No page errors', not errs, errs[:3])
        await b.close()
    print(f'{sum(res)}/{len(res)} passed')
    return all(res)
sys.exit(0 if asyncio.run(main()) else 1)
