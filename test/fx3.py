import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:4173/ru-play-with-simba#play'); await pg.wait_for_timeout(500)
        await pg.click('label.choice:has(input[value=w])'); await pg.click('label.choice:has(input[value=novice])'); await pg.click('button.primary.big'); await pg.wait_for_timeout(700)
        # square name under the mouse
        box = await pg.locator('#board-host .square[data-square="e4"]').bounding_box()
        await pg.mouse.move(box['x'] + box['width']/2, box['y'] + box['height']/2); await pg.wait_for_timeout(250)
        print('square tag:', await pg.evaluate("document.querySelector('.sq-name.on')?.textContent"))
        box2 = await pg.locator('#board-host .square[data-square="g8"]').bounding_box()
        await pg.mouse.move(box2['x'] + box2['width']/2, box2['y'] + box2['height']/2); await pg.wait_for_timeout(300)
        print('threats from Ng8:', await pg.evaluate("[...document.querySelectorAll('[data-threat]')].map(e=>e.dataset.square)"))
        await pg.screenshot(path='shots/v117-threats.png')
        # hint → idea pose
        await pg.evaluate('window.__simba.controller.hintBtn.click()'); await pg.wait_for_timeout(300)
        print('idea pop:', await pg.evaluate("!!document.querySelector('.cat-pop.idea')"))
        await pg.screenshot(path='shots/v113-idea.png'); await pg.wait_for_timeout(2500)
        # check beam: white gives check
        await pg.evaluate("window.__simba.controller.testPosition('rnbqk1nr/pppp1ppp/8/4p3/1b2P3/3P4/PPP2PPP/RNBQKBNR w KQkq - 1 3', 'w')"); await pg.wait_for_timeout(500)
        await pg.click('#board-host .square[data-square="c1"]'); await pg.click('#board-host .square[data-square="d2"]')
        await pg.evaluate("window.__simba.controller.testPosition('rnbqkbnr/ppp2ppp/8/3pp3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 3', 'w')"); await pg.wait_for_timeout(500)
        await pg.click('#board-host .square[data-square="f1"]'); await pg.click('#board-host .square[data-square="b5"]')
        n = 0
        for _ in range(40):
            n = await pg.evaluate("document.querySelectorAll('.check-beam').length")
            if n: break
            await pg.wait_for_timeout(50)
        print('check beam:', n, await pg.evaluate('window.__simba.controller.chess.history().join(" ")'))
        await pg.screenshot(path='shots/v111-check-beam.png')
        # theme reveal
        print('view transitions:', await pg.evaluate("!!document.startViewTransition"))
        print('errors', errs)
        await b.close()
asyncio.run(main())
