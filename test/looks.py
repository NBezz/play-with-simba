# v119–128: piece sets, board skins, awards, mate replay
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:4173/ru-play-with-simba#play'); await pg.wait_for_timeout(500)
        await pg.click('label.choice:has(input[value=w])'); await pg.click('label.choice:has(input[value=novice])'); await pg.click('button.primary.big'); await pg.wait_for_timeout(350)
        await pg.screenshot(path='shots/v124-march-in.png'); await pg.wait_for_timeout(900)
        await pg.click('#style-toggle'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/v119-style-menu.png')
        for pieces, board in [('classic', 'wood'), ('neon', 'marble'), ('club', 'sand')]:
            await pg.click(f'.swatch.pieces-{pieces}'); await pg.click(f'.swatch.board-{board}'); await pg.wait_for_timeout(250)
            await pg.screenshot(path=f'shots/v119-{pieces}-{board}.png', clip={'x': 120, 'y': 190, 'width': 560, 'height': 570})
        print('look saved:', await pg.evaluate("localStorage.getItem('simba-look')"))
        await pg.keyboard.press('Escape')
        await pg.click('.swatch.pieces-club') if await pg.query_selector('.swatch.pieces-club') else None
        # mate in one for white: awards + replay
        await pg.evaluate("window.__simba.controller.testPosition('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', 'w')"); await pg.wait_for_timeout(500)
        await pg.click('#board-host .square[data-square="a1"]'); await pg.click('#board-host .square[data-square="a8"]'); await pg.wait_for_timeout(900)
        print('mate zoom:', await pg.evaluate("document.querySelector('#board-host').classList.contains('mate-zoom')"), 'gold ghost:', await pg.evaluate("document.querySelectorAll('.pc.ghost.gold').length"))
        await pg.screenshot(path='shots/v123-mate-replay.png')
        print('toasts:', await pg.evaluate("[...document.querySelectorAll('.badge-toast strong')].map(e=>e.textContent)"))
        await pg.wait_for_timeout(2600)
        await pg.screenshot(path='shots/v121-badge-toast.png')
        await pg.evaluate("document.querySelector('.result-overlay button, .result button')?.click()")
        await pg.evaluate("document.querySelector('#respect').click()"); await pg.wait_for_timeout(300)
        print('shelf:', await pg.evaluate("document.querySelector('.badge-shelf h3')?.textContent"), await pg.evaluate("document.querySelectorAll('.badge-shelf li.earned').length"))
        await pg.screenshot(path='shots/v121-badge-shelf.png')
        print('errors', errs)
        await b.close()
asyncio.run(main())
