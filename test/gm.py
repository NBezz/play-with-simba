# Grandmaster level: Stockfish loads on demand, answers, survives restarts while thinking.
import asyncio
from playwright.async_api import async_playwright
BASE = 'http://localhost:4173'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        errors, urls = [], []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        pg.on('request', lambda r: urls.append(r.url))
        await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.wait_for_timeout(400)
        print('stockfish before choosing level:', any('stockfish-19' in u for u in urls))
        await pg.click('label.choice:has(input[value=w])'); await pg.click('label.choice:has(input[value=gm])')
        await pg.screenshot(path='shots/v72-gm-level.png')
        await pg.click('text=Начать партию'); await pg.wait_for_timeout(300)
        for mv in ['a2a3', 'h2h3', 'b2b3', 'g2g3']:
            n = await pg.evaluate('window.__simba.controller.chess.history().length')
            await pg.click(f'#board-host .square[data-square="{mv[:2]}"]'); await pg.click(f'#board-host .square[data-square="{mv[2:]}"]')
            await pg.wait_for_function(f'window.__simba.controller.chess.history().length >= {n + 2}', timeout=20000)
            await pg.wait_for_timeout(400)
        print('history:', await pg.evaluate('window.__simba.controller.chess.history().join(" ")'))
        print('stockfish loaded:', [u.split('/')[-1] for u in urls if 'stockfish' in u])
        # restart while Stockfish thinks, then play on
        n = await pg.evaluate('window.__simba.controller.chess.history().length')
        await pg.click('#board-host .square[data-square="c2"]'); await pg.click('#board-host .square[data-square="c3"]')
        await pg.wait_for_timeout(500)
        await pg.click('text=Новая партия'); await pg.wait_for_timeout(500)
        if await pg.is_visible('text=Начать партию'):
            await pg.click('label.choice:has(input[value=gm])'); await pg.click('text=Начать партию'); await pg.wait_for_timeout(300)
        await pg.click('#board-host .square[data-square="e2"]'); await pg.click('#board-host .square[data-square="e4"]')
        await pg.wait_for_function('window.__simba.controller.chess.history().length >= 2', timeout=20000)
        await pg.wait_for_timeout(700)
        await pg.click('#board-host .square[data-square="f1"]'); await pg.click('#board-host .square[data-square="c4"]')
        try:
            await pg.wait_for_function('window.__simba.controller.chess.history().length >= 4', timeout=20000)
        except Exception:
            print('STUCK', await pg.evaluate('[window.__simba.controller.chess.history().join(" "), window.__simba.bot.sfId, window.__simba.bot.sf?.outstanding, !!window.__simba.bot.sf?.current, !!window.__simba.bot.pending]'))
        print('after restart:', await pg.evaluate('window.__simba.controller.chess.history().join(" ")'))
        await pg.screenshot(path='shots/v72-gm-game.png')
        print('errors:', errors)
        await b.close()
asyncio.run(main())
