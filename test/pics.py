# v129–133: geometry pieces, backdrops, illustrated awards, puzzle covers
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:4173/ru-play-with-simba#play'); await pg.wait_for_timeout(500)
        await pg.click('label.choice:has(input[value=w])'); await pg.click('label.choice:has(input[value=novice])'); await pg.click('button.primary.big'); await pg.wait_for_timeout(1500)
        await pg.click('#style-toggle'); await pg.wait_for_timeout(300)
        await pg.click('.swatch.pieces-geo'); await pg.click('.swatch.scene-day'); await pg.wait_for_timeout(1200)
        await pg.screenshot(path='shots/v129-geo-day-menu.png')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='shots/v129-geo-day.png')
        await pg.click('#style-toggle'); await pg.click('.swatch.pieces-club'); await pg.click('.swatch.scene-hall'); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(1200)
        await pg.evaluate('scrollTo(0,0)'); await pg.wait_for_timeout(200); await pg.screenshot(path='shots/v130-hall.png')
        await pg.evaluate("localStorage.setItem('simba-badges', JSON.stringify(['firstWin','quick','puzzles']))")
        await pg.evaluate("document.querySelector('#respect').click()"); await pg.wait_for_timeout(600)
        await pg.screenshot(path='shots/v131-badges.png')
        await pg.keyboard.press('Escape')
        await pg.goto('http://localhost:4173/ru-play-with-simba#position-1'); await pg.reload(); await pg.wait_for_timeout(1800); await pg.evaluate('scrollTo(0,0)'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/v132-cover.png')
        ph = await b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        await ph.goto('http://localhost:4173/ru-play-with-simba#position-2'); await ph.wait_for_timeout(1500)
        await ph.screenshot(path='shots/v132-cover-phone.png', full_page=True)
        print('errors:', errs)
        await b.close()
asyncio.run(main())
