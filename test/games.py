# v144: tournament games — list, filter, replay with notes, guess the move, play on from a move
import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:4173/ru-play-with-simba'); await pg.wait_for_timeout(600)
        await pg.click('[data-start=games]'); await pg.wait_for_timeout(1500)
        print('rows:', await pg.evaluate("document.querySelectorAll('.game-row').length"))
        await pg.screenshot(path='shots/v144-games-list.png')
        await pg.click('.game-filters .chip:nth-child(2)'); await pg.wait_for_timeout(200)
        print('final rows:', await pg.evaluate("document.querySelectorAll('.game-row').length"))
        await pg.click('.game-row'); await pg.wait_for_timeout(500)
        print('hash:', await pg.evaluate("location.hash"), 'moves:', await pg.evaluate("document.querySelectorAll('.game-moves .mv').length"))
        # jump to the first marked moment with guess mode off: the note shows after the move
        await pg.evaluate("document.querySelector('.game-moments .chip').click()"); await pg.wait_for_timeout(400)
        await pg.click('#board-controls .ctl:nth-child(3)'); await pg.wait_for_timeout(500)
        print('note:', (await pg.evaluate("document.querySelector('.game-note').textContent"))[:120])
        await pg.screenshot(path='shots/v144-game-note.png')
        # guess mode: back to the moment, the board waits; play the right move by squares
        await pg.check('.guess-toggle input'); await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector('.game-moments .chip').click()"); await pg.wait_for_timeout(500)
        c = await pg.evaluate("(() => { const g = window.__simba.controller; return {ply: g.ply, waiting: g.waiting}; })()")
        print('guess state:', c)
        want = await pg.evaluate("(async () => { const g = window.__simba.controller; const {Chess} = await import('/node_modules/chess.js/dist/esm/chess.js').catch(() => ({})); return null; })()")
        mv = await pg.evaluate("(() => { const g = window.__simba.controller; const san = g.sans[g.ply]; const m = g.chess.moves({verbose: true}).find(x => x.san === san); return [m.from, m.to]; })()")
        await pg.screenshot(path='shots/v144-guess.png')
        # a wrong move first
        wrong = await pg.evaluate("(() => { const g = window.__simba.controller; const san = g.sans[g.ply]; const m = g.chess.moves({verbose: true}).find(x => x.san !== san); return [m.from, m.to]; })()")
        await pg.click(f'#board-host .square[data-square="{wrong[0]}"]'); await pg.click(f'#board-host .square[data-square="{wrong[1]}"]'); await pg.wait_for_timeout(1400)
        print('wrong shown:', await pg.evaluate("!!document.querySelector('.game-note .wrong')"))
        await pg.click(f'#board-host .square[data-square="{mv[0]}"]'); await pg.click(f'#board-host .square[data-square="{mv[1]}"]'); await pg.wait_for_timeout(700)
        print('right shown:', await pg.evaluate("!!document.querySelector('.game-note .right')"), 'ply now:', await pg.evaluate("window.__simba.controller.ply"))
        await pg.screenshot(path='shots/v144-guess-right.png')
        # play on against Simba from here
        await pg.uncheck('.guess-toggle input')
        await pg.click('#board-controls .ctl.strong'); await pg.wait_for_timeout(3500)
        st = await pg.evaluate("(() => { const c = window.__simba.controller; return {mode: document.querySelector('#simba-app').dataset.mode, colour: c.colour, moves: c.chess.history().length, meta: document.querySelector('#panel-head .meta')?.textContent}; })()")
        print('play from here:', st)
        await pg.screenshot(path='shots/v144-play-from-here.png')
        # a deep link opens the game at a ply
        await pg.goto('http://localhost:4173/he-play-with-simba#game-cYobFoeu-69'); await pg.wait_for_timeout(1800)
        print('deep link:', await pg.evaluate("window.__simba.controller?.ply"), await pg.evaluate("document.querySelector('.game-note')?.textContent?.slice(0,80)"))
        await pg.screenshot(path='shots/v144-he-deeplink.png')
        ph = await b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        await ph.goto('http://localhost:4173/ru-play-with-simba#games'); await ph.wait_for_timeout(1500)
        await ph.screenshot(path='shots/v144-games-phone.png')
        await ph.click('.game-row'); await ph.wait_for_timeout(600)
        await ph.screenshot(path='shots/v144-game-phone.png', full_page=True)
        print('errors:', errs)
        await b.close()
asyncio.run(main())
