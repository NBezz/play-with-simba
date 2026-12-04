import asyncio
from playwright.async_api import async_playwright
BASE='http://localhost:4173'
PGN='1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3#'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        errs=[]
        for lang,vw,vh,name in [('ru',1440,900,'desk'),('he',390,844,'phone')]:
            pg=await b.new_page(viewport={'width':vw,'height':vh},device_scale_factor=2 if vw<500 else 1)
            pg.on('pageerror',lambda e: errs.append(str(e)))
            pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and '404' not in m.text else None)
            await pg.goto(f'{BASE}/{lang}-play-with-simba#play'); await pg.wait_for_timeout(500)
            await pg.click('form.setup button[type=submit]'); await pg.wait_for_timeout(400)
            await pg.evaluate(f"""()=>{{const c=window.__simba.controller;const C=c.chess.constructor;const ch=new C();ch.loadPgn('{PGN}');c.chess=ch;c.colour='w';c.checkOver();}}""")
            await pg.wait_for_selector('.result-overlay .review-open',timeout=4000)
            await pg.screenshot(path=f'shots/v21-result-{name}.png')
            await pg.click('.result-overlay .review-open')
            await pg.wait_for_function("document.querySelector('.review-progress') && document.querySelector('.review-progress').textContent===''",timeout=30000)
            await pg.wait_for_timeout(700)
            info=await pg.evaluate("({moments:[...document.querySelectorAll('.rv-moment')].map(b=>b.innerText.replace(/\\n/g,' | ')),summary:document.querySelector('.review-summary').textContent,dots:document.querySelectorAll('.rv-dot').length,arrows:document.querySelectorAll('#board-host svg g path.arrow-line, .arrows g').length})")
            print(lang,info)
            await pg.screenshot(path=f'shots/v21-review-{name}.png',full_page=(vw<500))
        print('errors',errs)
        await b.close()
asyncio.run(main())
