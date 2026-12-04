import sys, asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        errors=[]
        for name,w,h,url,actions in [
          ('m-home',390,844,'/ru-play-with-simba',[]),
          ('m-puzzle',390,844,'/ru-play-with-simba#position-1',[]),
          ('d-puzzle',1440,900,'/ru-play-with-simba#position-1',[]),
          ('d-play',1440,900,'/ru-play-with-simba#play',[]),
        ]:
            pg = await b.new_page(viewport={'width':w,'height':h}, device_scale_factor=2 if w<500 else 1)
            pg.on('console', lambda m: errors.append(m.text) if m.type in ('error','warning') else None)
            pg.on('pageerror', lambda e: errors.append(str(e)))
            await pg.goto('http://localhost:4173'+url); await pg.wait_for_timeout(700)
            await pg.screenshot(path=f'/home/claude/simba/shots/{name}.png')
            await pg.close()
        print('\n'.join(errors) or 'no errors')
        await b.close()
asyncio.run(main())
