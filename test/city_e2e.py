# «Город на доске» (v167): the city opens from the home screen, buildings are put down by pressing a square, a
# building that stands is lifted by pressing it again, a level is won when every house is happy, stars are kept,
# the next level opens, hints point at a square, the levels follow the rules of the pieces, and nothing breaks.
import asyncio, sys, json
from playwright.async_api import async_playwright
from browser import launch, NAME
BASE = 'http://localhost:4173'
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info)
# the screen point of a square's middle
PT = """(sq) => { const svg = document.querySelector('.city-svg'), f = 'abcdefgh'.indexOf(sq[0]), r = +sq[1];
  const x = 40 + f * 100 + 50, y = 132 + (8 - r) * 80 + 40, m = svg.getScreenCTM(); const p = new DOMPoint(x, y).matrixTransform(m); return [p.x, p.y]; }"""
async def press(pg, sq):
    await pg.evaluate("document.querySelector('.city-svg').scrollIntoView({block: 'center'})")
    x, y = await pg.evaluate(PT, sq); await pg.mouse.click(x, y); await pg.wait_for_timeout(250)
async def main():
    async with async_playwright() as p:
        b = await launch(p)
        for vp in ({'width': 402, 'height': 874}, {'width': 1440, 'height': 900}):
            pg = await b.new_page(viewport=vp, has_touch=False); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(BASE + '/ru-play-with-simba'); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(800)
            tag = 'phone' if vp['width'] < 500 else 'desk'
            await pg.click('[data-minis]'); await pg.wait_for_selector('.mini-dialog')
            check(f'{tag}: the mini games window has the city', await pg.is_visible('.mini-dialog [data-mini=city]'))
            await pg.click('.mini-dialog [data-mini=city]'); await pg.wait_for_selector('.city-svg', timeout=10000); await pg.wait_for_timeout(1200)   # (the page scrolls smoothly to the game)
            check(f'{tag}: the city opens on its first level', pg.url.endswith('#city-L1') and await pg.evaluate("document.querySelector('#simba-app').dataset.mode") == 'city')
            check(f'{tag}: the chess board is hidden in the city', not await pg.is_visible('#board-host'))
            locked = await pg.evaluate("[...document.querySelectorAll('.city-lv')].map(b => b.disabled)")
            check(f'{tag}: 28 levels, only the first open', len(locked) == 28 and locked[0] is False and all(locked[1:]), locked[:4])
            # a wrong square first: the houses stay unhappy; lifting it gives the café back
            await press(pg, 'a1')
            check(f'{tag}: a café on a far square makes nobody happy', (await pg.inner_text('.city-count')).startswith('Довольных домов: 0'), await pg.inner_text('.city-count'))
            check(f'{tag}: the café is used up', await pg.evaluate("document.querySelector('.city-tool').disabled") is True)
            await press(pg, 'a1')
            check(f'{tag}: pressing it again lifts it', await pg.evaluate("!document.querySelector('.city-tool').disabled"))
            # the hint names a square, and the answer there wins the level
            await pg.click('#board-controls button:has-text("Подсказка")')
            say = await pg.inner_text('.city-rule')
            sq = say.split(' на ')[-1].strip()[:2]
            check(f'{tag}: the hint names a building and a square', 'Кафе' in say and sq[0] in 'abcdefgh', say)
            await press(pg, sq); await pg.wait_for_timeout(700)
            check(f'{tag}: every house happy wins the level', 'Все довольны' in await pg.inner_text('#panel'), await pg.inner_text('.city-rule'))
            st = await pg.evaluate("JSON.parse(localStorage.getItem('simba-city') || '{}')")
            check(f'{tag}: two stars after one hint, kept', (st.get('stars') or {}).get('L1') == 2, st)
            check(f'{tag}: the next level opens', await pg.evaluate("!document.querySelectorAll('.city-lv')[1].disabled"))
            await pg.click('#board-controls button:has-text("Следующий уровень")'); await pg.wait_for_timeout(500)
            check(f'{tag}: next goes to level 2', pg.url.endswith('#city-L2'))
            check(f'{tag}: no page errors', not errs, errs[:3])
            await pg.close()
        # every level, solved by its stored answer through the page: each one is won (the rules in the page agree with the maker)
        pg = await b.new_page(viewport={'width': 1440, 'height': 900}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(BASE + '/ru-play-with-simba'); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(600)
        levels = json.loads(open('/tmp/city-levels.json').read())
        won = 0
        for k, lv in enumerate(levels):
            await pg.goto(BASE + f'/ru-play-with-simba#city-{lv["id"]}'); await pg.wait_for_selector('.city-svg'); await pg.wait_for_timeout(300)
            if not pg.url.endswith(lv['id']): break
            for i, kind in lv['answer']:
                sq = 'abcdefgh'[i % 8] + str(i // 8 + 1)
                await pg.click(f'.city-tool:nth-child({list(lv["kit"]).index(kind) + 1})'); await press(pg, sq)
            await pg.wait_for_timeout(500)
            if 'Все довольны' in await pg.inner_text('#panel'): won += 1
            else: print('  not won:', lv['id'], await pg.inner_text('.city-count')); break
        check(f'All {len(levels)} levels can be won with their answers, one after another', won == len(levels), won)
        check('No page errors while solving all levels', not errs, errs[:3])
        # «Мой город» (v168): built from what was earned; houses grow; a villa on the eighth rank; gifts from Simba
        pg = await b.new_page(viewport={'width': 1440, 'height': 900}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(BASE + '/ru-play-with-simba'); await pg.evaluate('localStorage.clear()'); await pg.goto('about:blank')
        await pg.goto(BASE + '/ru-play-with-simba#city-town'); await pg.wait_for_selector('.city-svg'); await pg.wait_for_timeout(600)
        tools = await pg.evaluate("[...document.querySelectorAll('.city-tool')].map(b => b.textContent)")
        check('A new town has three houses and nothing else', tools == ['Дом×3'], tools)
        gifts = await pg.evaluate("[...document.querySelectorAll('.city-gift')].map(g => g.classList.contains('got'))")
        check('Seven gifts from Simba, none yet', len(gifts) == 7 and not any(gifts), gifts)
        await pg.click('.city-gift:first-child button'); await pg.wait_for_timeout(1500)
        check('“How to get it” on the lighthouse opens a game against Simba', await pg.evaluate("document.querySelector('#simba-app').dataset.mode") == 'play')
        # earned: all chapters done, wins, days, lessons, homework
        stars = json.dumps({f'L{k}': 3 for k in range(1, 29)})
        await pg.evaluate(f"""localStorage.setItem('simba-city', JSON.stringify({{stars: {stars}}}));
          localStorage.setItem('simba-city-earn', JSON.stringify({{days: ['2026-12-01', '2026-12-02', '2026-12-03'], wins: {{club: 1}}}}));
          localStorage.setItem('simba-badges', JSON.stringify(['firstWin']));""")
        await pg.goto('about:blank'); await pg.goto(BASE + '/ru-play-with-simba#city-town'); await pg.wait_for_selector('.city-svg'); await pg.wait_for_timeout(600)
        tools = await pg.evaluate("Object.fromEntries([...document.querySelectorAll('.city-tool')].map(b => [b.querySelector('.city-tool-name').textContent, b.querySelector('.city-tool-n').textContent]))")
        check('Levels give buildings by chapter and houses; wins give the lighthouse and the wheel', tools.get('Дом') == '×40' and tools.get('Кафе') == '×4' and tools.get('Стадион') == '×3' and tools.get('Маяк') == '×1' and tools.get('Колесо обозрения') == '×1' and 'Золотой Симба' not in tools, tools)
        # a villa: a house on c8 with a café (b7), a tram (c6... on the file) and a library (d7)
        async def place(name, sqn):
            await pg.click(f'.city-tool:has(.city-tool-name:text-is("{name}"))'); await press(pg, sqn)
        await place('Дом', 'c8'); await place('Кафе', 'b7'); await place('Трамвай', 'c5'); await place('Библиотека', 'd7')
        await pg.wait_for_timeout(400)
        cnt = await pg.inner_text('.city-count')
        check('A house on the eighth rank with three services becomes a villa', 'вилл: 1' in cnt, cnt)
        check('…and the player is told why, as a pawn that promotes', 'виллой' in await pg.inner_text('.city-rule'), await pg.inner_text('.city-rule'))
        check('Residents come out at the happy house', 'жителей на улицах: 2 из 3' in cnt, cnt)
        await pg.goto('about:blank'); await pg.goto(BASE + '/ru-play-with-simba#city-town'); await pg.wait_for_selector('.city-svg'); await pg.wait_for_timeout(500)
        check('The town is kept', 'вилл: 1' in await pg.inner_text('.city-count'), await pg.inner_text('.city-count'))
        check('No page errors in the town', not errs, errs[:3])
        await b.close()
    print(f'{sum(res)}/{len(res)} passed')
    return all(res)
sys.exit(0 if asyncio.run(main()) else 1)
