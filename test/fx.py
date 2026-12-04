import asyncio
from playwright.async_api import async_playwright
FEN='r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg=await b.new_page(viewport={'width':1440,'height':900})
        await pg.goto('http://localhost:4173/ru-play-with-simba#play'); await pg.wait_for_timeout(500)
        await pg.click('form.setup button[type=submit]'); await pg.wait_for_timeout(400)
        await pg.evaluate(f"window.__simba.controller.testPosition('{FEN}','w')"); await pg.wait_for_timeout(600)
        await pg.click('#board-host .square[data-square="h5"]'); await pg.click('#board-host .square[data-square="f7"]')
        for t,n in [(330,'a'),(300,'b'),(1500,'c'),(500,'d')]:
            await pg.wait_for_timeout(t); await pg.screenshot(path=f'shots/fx-{n}.png',clip={'x':130,'y':190,'width':560,'height':560})
        await b.close()
asyncio.run(main())
