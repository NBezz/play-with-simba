# Browser checks of version 160: the coach's homework is the first button, three cards about the coach replace the 2019 card.
import asyncio, sys
from playwright.async_api import async_playwright
from browser import launch
BASE = 'http://localhost:4173'
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info)
async def main():
    async with async_playwright() as p:
        b = await launch(p)
        for lang, pre, word in [('ru', 'ru-', 'тренер'), ('he', 'he-', 'מאמן')]:
            pg = await b.new_page(viewport={'width': 1280, 'height': 900})
            errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(f'{BASE}/{pre}play-with-simba'); await pg.wait_for_timeout(1200)
            first = await pg.evaluate("document.querySelector('.start-buttons .start').dataset.start")
            top = await pg.evaluate("(() => { const b = [...document.querySelectorAll('.start-buttons .start')].map(x => [x.dataset.start, Math.round(x.getBoundingClientRect().top)]); return b.every(x => x[1] >= b[0][1]) ? b[0][0] : 'not on top'; })()")
            check(f'{lang}: the coach\'s homework is the first and the topmost button', first == 'hw' and top == 'hw', [first, top])
            ids = await pg.evaluate("[...document.querySelectorAll('.story')].map(s => s.id)")
            check(f'{lang}: three cards about the coach stand where the 2019 card was', ids[2:5] == ['story-coach-pupils', 'story-coach-teacher', 'story-coach-player'] and 'story-so-960' not in ids, ids)
            txt = await pg.evaluate("[...document.querySelectorAll('#story-coach-pupils, #story-coach-teacher, #story-coach-player')].map(s => s.textContent).join(' ')")
            check(f'{lang}: the cards are in the page\'s language and name no child', word in txt.lower() and not any(n in txt for n in ['Эмма', 'Emma', 'אמה', 'Малахи', 'Yoel', 'Йоэль', 'Юли ', ' Эли ']), txt[:160])
            imgs = await pg.evaluate("[...document.querySelectorAll('#story-coach-pupils img, #story-coach-teacher img')].map(i => i.dataset.photo || i.getAttribute('src'))")
            check(f'{lang}: the photographs are the site\'s own files', imgs == ['/assets/iskhakov-pupils.jpg', '/assets/iskhakov-diploma.webp'], imgs)
            href = await pg.get_attribute('#story-coach-teacher a.button', 'href')
            check(f'{lang}: "About the coach" leads to his page on the site', href == f'/{pre}chess-iskhakov', href)
            await pg.evaluate("document.querySelector('#story-coach-pupils button.primary').click()"); await pg.wait_for_function("() => document.querySelector('#simba-app').dataset.mode === 'hw'", timeout=10000)
            check(f'{lang}: the card opens the coach\'s homework', True)
            check(f'{lang}: no page errors', not errs, errs[:3])
            await pg.close()
        await b.close()
    print(f'{sum(res)}/{len(res)} passed')
    return all(res)
sys.exit(0 if asyncio.run(main()) else 1)
