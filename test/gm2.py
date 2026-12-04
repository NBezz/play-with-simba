# v73–v77: strength pills, loading bar, Stockfish hint and review, grandmaster pose.
import asyncio
from playwright.async_api import async_playwright
BASE = 'http://localhost:4173'
async def slow(route):
    await asyncio.sleep(1.5); await route.continue_()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        sf_lines = []
        await pg.route('**/stockfish-19-lite-single.wasm', lambda r: asyncio.ensure_future(slow(r)))
        await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.wait_for_timeout(400)
        await pg.click('label.choice:has(input[value=w])')
        await pg.click('.gm-elo .pill:has(input[value="2200"])')
        print('gm level checked by pill:', await pg.is_checked('input[name=level][value=gm]'))
        await pg.screenshot(path='shots/v73-gm-pills.png', clip={'x': 700, 'y': 560, 'width': 640, 'height': 260})
        await pg.click('text=Начать партию'); await pg.wait_for_timeout(700)
        print('meta:', await pg.inner_text('#panel-head .meta'))
        print('gm pose on start:', await pg.evaluate("!!document.querySelector('.cat-pop.gm')"))
        await pg.click('#board-host .square[data-square="a2"]'); await pg.click('#board-host .square[data-square="a3"]')
        seen_loading = False
        for _ in range(60):
            if await pg.evaluate("!!document.querySelector('.status.loading')"):
                seen_loading = await pg.inner_text('.status'); await pg.screenshot(path='shots/v73-loading.png'); break
            await pg.wait_for_timeout(20)
        print('loading bar seen:', seen_loading)
        for _ in range(40):
            pose = await pg.evaluate("document.querySelector('.cat-peek.show')?.dataset.pose")
            if pose: break
            await pg.wait_for_timeout(50)
        print('peek pose while thinking:', pose)
        await pg.wait_for_function('window.__simba.controller.chess.history().length >= 2', timeout=20000)
        print('elo sent:', await pg.evaluate('window.__simba.bot.sf.elo'))
        await pg.wait_for_timeout(800)
        await pg.evaluate('window.__simba.controller.hintBtn.click()')
        await pg.wait_for_timeout(200)
        await pg.wait_for_function('!window.__simba.bot.busy && !window.__simba.controller.hintBtn.disabled', timeout=15000)
        print('hint arrow shown; elo after hint:', await pg.evaluate('window.__simba.bot.sf.elo'), 'colour:', await pg.evaluate("document.querySelector('#board-host .arrow-line')?.getAttribute('stroke')"))
        # resign quickly to get a review: play a few moves then use the game-over path via resign button if present
        for mv in ['h2h3', 'b2b3']:
            n = await pg.evaluate('window.__simba.controller.chess.history().length')
            await pg.click(f'#board-host .square[data-square="{mv[:2]}"]'); await pg.click(f'#board-host .square[data-square="{mv[2:]}"]')
            try:
                await pg.wait_for_function(f'window.__simba.controller.chess.history().length >= {n + 2}', timeout=20000)
            except Exception:
                print('STUCK', await pg.evaluate('[window.__simba.controller.chess.history().join(" "), window.__simba.bot.sfId, window.__simba.bot.sf.outstanding, !!window.__simba.bot.sf.current, window.__simba.bot.busy]')); raise
            await pg.wait_for_timeout(700)
        await pg.evaluate('window.__simba.controller.resign()')
        await pg.wait_for_timeout(500)
        await pg.wait_for_timeout(2500); btn = await pg.query_selector('button:has-text("Разбор партии")')
        if btn:
            await btn.click()
            await pg.wait_for_timeout(300)
            print('review note:', await pg.inner_text('.fine'))
            await pg.wait_for_function("!document.querySelector('.review-progress')?.textContent", timeout=30000)
            print('review summary:', (await pg.inner_text('#panel'))[:200].replace('\n', ' | '))
            await pg.screenshot(path='shots/v75-sf-review.png')
        else:
            print('no review button')
        print('errors:', errors)
        await b.close()
asyncio.run(main())
