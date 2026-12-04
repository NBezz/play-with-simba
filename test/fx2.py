import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg=await b.new_page(viewport={'width':1440,'height':900})
        errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:4173/ru-play-with-simba#play'); await pg.wait_for_timeout(500)
        await pg.click('form.setup button[type=submit]'); await pg.wait_for_timeout(1100)
        await pg.screenshot(path='shots/fx2-hello.png',clip={'x':100,'y':120,'width':640,'height':760})
        # player wins a rook: white Q takes black rook on a8
        await pg.evaluate("window.__simba.controller.testPosition('r3k3/8/8/8/8/8/8/Q3K3 w q - 0 1','w')"); await pg.wait_for_timeout(500)
        await pg.click('#board-host .square[data-square="a1"]'); await pg.click('#board-host .square[data-square="a8"]')
        await pg.wait_for_timeout(1100)
        await pg.screenshot(path='shots/fx2-shock.png',clip={'x':100,'y':120,'width':640,'height':760})
        # castling
        await pg.evaluate("window.__simba.controller.testPosition('r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1','w')"); await pg.wait_for_timeout(2500)
        await pg.click('#board-host .square[data-square="e1"]'); await pg.click('#board-host .square[data-square="g1"]')
        await pg.wait_for_timeout(420)
        await pg.screenshot(path='shots/fx2-castle.png',clip={'x':100,'y':120,'width':640,'height':760})
        # promotion
        await pg.evaluate("window.__simba.controller.testPosition('8/P6k/8/8/8/8/8/K7 w - - 0 1','w')"); await pg.wait_for_timeout(2500)
        await pg.click('#board-host .square[data-square="a7"]'); await pg.click('#board-host .square[data-square="a8"]')
        await pg.wait_for_timeout(300)
        q=await pg.query_selector('.promo button'); 
        if q: await q.click()
        await pg.wait_for_timeout(500)
        await pg.screenshot(path='shots/fx2-promo.png',clip={'x':100,'y':120,'width':640,'height':760})
        print('errors',errs)
        await b.close()
asyncio.run(main())
