import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h,tag in [(1440,900,'desktop-1440'),(390,844,'phone-390')]:
      pg=await b.new_page(viewport={'width':w,'height':h}, device_scale_factor=2 if w<500 else 1)
      await pg.goto('http://localhost:4173/ru-play-with-simba#play'); await pg.wait_for_timeout(500)
      await pg.click('label.choice:has(input[value=expert])'); await pg.click('text=Начать партию'); await pg.wait_for_timeout(700)
      await pg.click('#board-host .square[data-square="e2"]'); await pg.click('#board-host .square[data-square="e4"]'); await pg.wait_for_timeout(900)
      await pg.screenshot(path=f'shots/{tag}-thinking.png')
      await pg.wait_for_timeout(2500)
      await pg.evaluate("window.__simba.controller.testPosition('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4','w')"); await pg.wait_for_timeout(600)
      await pg.click('#board-host .square[data-square="h5"]'); await pg.click('#board-host .square[data-square="f7"]'); await pg.wait_for_timeout(1700)
      await pg.screenshot(path=f'shots/{tag}-win.png')
      await pg.close()
    await b.close()
asyncio.run(main())
