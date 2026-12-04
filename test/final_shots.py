import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        async def page(w, h):
            return await b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=2 if w < 500 else 1, has_touch=w < 500)
        pg = await page(390, 844); await pg.goto('http://localhost:4173/ru-play-with-simba'); await pg.wait_for_timeout(600)
        await pg.screenshot(path='shots/phone-390-home.png'); await pg.close()
        pg = await page(390, 844); await pg.goto('http://localhost:4173/ru-play-with-simba#position-1'); await pg.wait_for_timeout(500)
        await pg.screenshot(path='shots/phone-390-position.png'); await pg.close()
        for w, h, name in [(390, 844, 'phone-390-game'), (1440, 900, 'desktop-1440-game')]:
            pg = await page(w, h); await pg.goto('http://localhost:4173/ru-play-with-simba#play'); await pg.wait_for_timeout(400)
            await pg.click('label.choice:has(input[value=club])'); await pg.click('text=Начать партию')
            for a, c in [('e2','e4'), ('g1','f3'), ('f1','c4')]:
                await pg.wait_for_function('!window.__simba.bot.busy && window.__simba.controller.chess.turn()==="w"', timeout=8000); await pg.wait_for_timeout(500)
                await pg.click(f'#board-host .square[data-square="{a}"]'); await pg.click(f'#board-host .square[data-square="{c}"]')
            await pg.wait_for_function('!window.__simba.bot.busy && window.__simba.controller.chess.turn()==="w"', timeout=8000); await pg.wait_for_timeout(600)
            legal = await pg.evaluate("window.__simba.controller.chess.moves({verbose:true}).some(m=>m.san==='O-O')")
            if legal:
                await pg.click('#board-host .square[data-square="e1"]'); await pg.click('#board-host .square[data-square="g1"]')
                await pg.wait_for_timeout(250)
            else:
                await pg.click('#board-host .square[data-square="b1"]')
            await pg.screenshot(path=f'shots/{name}.png'); await pg.close()
        pg = await page(1440, 900); await pg.goto('http://localhost:4173/ru-play-with-simba#position-1'); await pg.wait_for_timeout(400)
        await pg.click('#board-host .square[data-square="c3"]'); await pg.click('#board-host .square[data-square="b5"]'); await pg.wait_for_timeout(1300)
        await pg.evaluate('scrollTo(0,0)'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='shots/desktop-1440-position-solved.png'); await pg.close()
        pg = await page(1440, 900); await pg.goto('http://localhost:4173/ru-play-with-simba'); await pg.wait_for_timeout(700)
        await pg.screenshot(path='shots/desktop-1440-home.png', full_page=True); await pg.close()
        pg = await page(390, 844); await pg.goto('http://localhost:4173/he-play-with-simba#position-1'); await pg.wait_for_timeout(500)
        await pg.screenshot(path='shots/phone-390-hebrew-position.png'); await pg.close()
        await b.close()
asyncio.run(main())
