import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg=await b.new_page(viewport={'width':1440,'height':900})
        await pg.goto('http://localhost:4173/ru-play-with-simba'); await pg.wait_for_timeout(1200)
        await pg.screenshot(path='shots/look-home.png')
        await pg.goto('http://localhost:4173/ru-play-with-simba#play'); await pg.wait_for_timeout(600)
        await pg.screenshot(path='shots/look-setup.png')
        await pg.click('form.setup button[type=submit]'); await pg.wait_for_timeout(500)
        for a,b2 in [('e2','e4'),('g1','f3')]:
            await pg.click(f'#board-host .square[data-square="{a}"]'); await pg.click(f'#board-host .square[data-square="{b2}"]')
            await pg.wait_for_function("!document.documentElement.querySelector('#app')?.hasAttribute('data-thinking')",timeout=8000)
            await pg.wait_for_timeout(900)
        await pg.screenshot(path='shots/look-game.png')
        await b.close()
asyncio.run(main())
