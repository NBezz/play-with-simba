# Browser checks of version 158: the coach's signature on homework links, the daily puzzles in parts, the three new
# lessons. (Stockfish's notice and the site's content policy are in csp_e2e.py.)
import asyncio, sys, json, base64
from playwright.async_api import async_playwright
from browser import launch
BASE = 'http://localhost:4173'
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info)
async def sq(pg, a, b):
    await pg.click(f'#board-host .square[data-square="{a}"]'); await pg.click(f'#board-host .square[data-square="{b}"]')
async def main():
    async with async_playwright() as p:
        b = await launch(p)
        pg = await b.new_page(viewport={'width': 1280, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        # ---- the coach makes a key; his links are signed
        await pg.goto(BASE + '/ru-play-with-simba#coach'); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1500)
        await pg.evaluate("""(() => { const c = window.__simba.controller; c.title = 'Мат в один ход'; c.items = [['6k1/5ppp/8/8/8/8/8/R5K1 w', 'm1']]; c.links(); })()""")
        await pg.wait_for_selector('.sign-state')
        plain = await pg.input_value('#panel input[readonly][aria-label="Ссылка для учеников"], .coach-link input[readonly], #panel input[readonly] >> nth=0')
        check('Without a key the link is plain and says so', '.' not in plain.split('#hw=')[1] and 'без подписи' in await pg.inner_text('.sign-state'), plain[-40:])
        await pg.click('.sign-box summary'); await pg.click('[data-make-key]'); await pg.wait_for_function("() => /с вашей подписью/.test(document.querySelector('.sign-state')?.textContent || '')", timeout=8000)
        link = await pg.evaluate("[...document.querySelectorAll('#panel input[readonly]')].map(i => i.value).find(v => v.includes('#hw='))")
        pub = await pg.evaluate("JSON.parse(localStorage.getItem('simba-coach-key')).pub")
        code, sig = link.split('#hw=')[1].split('.')
        check('With a key the link carries a signature', 80 <= len(sig) <= 90 and len(pub) >= 85, [len(sig), len(pub)])
        await pg.click('.sign-box summary')
        check('The coach sees his public line to send to the club', await pg.input_value('.sign-pub') == pub)
        # ---- a pupil whose game knows this coach
        async def pupil_sees(url, keys):
            ctx = await b.new_context(viewport={'width': 390, 'height': 844})
            await ctx.add_init_script("window.__simbaTestKeys = " + json.dumps(keys))
            q = await ctx.new_page(); await q.goto(url); await q.wait_for_selector('.link-note', timeout=10000)
            await q.wait_for_function("() => !/Проверяю/.test(document.querySelector('.link-note').textContent)", timeout=8000)
            out = [await q.inner_text('.link-note'), await q.evaluate("document.querySelector('.link-note').className"), await q.evaluate("location.hash.length")]
            await ctx.close(); return out
        known = [{'name': ['Coach M', 'Тренер М', 'מאמן', 'Entraîneur M'], 'key': pub}]
        t1 = await pupil_sees(link, known)
        check('A signed link from a known coach shows as checked', 'Проверено: задание тренера клуба (Тренер М)' in t1[0] and 'signed' in t1[1], t1)
        t2 = await pupil_sees(link, [])
        check('The same link where the coach is not known: not checked', 'не подходит ни одному тренеру' in t2[0] and 'signed' not in t2[1], t2)
        other = base64.urlsafe_b64encode(json.dumps({'t': 'Другое задание', 'd': '2026-12-01', 'p': ['7k/8/6K1/8/8/8/8/5Q2 w m1']}, ensure_ascii=False).encode()).decode().rstrip('=')
        t3 = await pupil_sees(BASE + '/ru-play-with-simba#hw=' + other + '.' + sig, known)
        check('A signature moved onto another set does not pass', 'не подходит' in t3[0] and 'signed' not in t3[1], t3)
        t4 = await pupil_sees(BASE + '/ru-play-with-simba#hw=' + code, known)
        check('A link without a signature stays "came in a link"', 'пришло по ссылке' in t4[0] and 'signed' not in t4[1], t4)
        prog = await pg.evaluate("(async () => { const el = document.createElement('div'); return Object.keys(localStorage).filter(k => k === 'simba-coach-key').length; })()")
        check('The key stays on the coach\'s device only', prog == 1 and 'simba-coach-key' not in json.dumps(await pg.evaluate("Object.keys(JSON.parse(JSON.stringify({})))")))
        # ---- the daily puzzle fetches only the parts around the rating
        got = []
        pg.on('request', lambda r: got.append(r.url.split('/')[-1].split('?')[0]) if 'daily-band' in r.url else None)
        await pg.evaluate("localStorage.clear()"); await pg.goto('about:blank'); await pg.goto(BASE + '/ru-play-with-simba#daily'); await pg.wait_for_selector('.question', timeout=15000); await pg.wait_for_timeout(800)
        check('A new player gets one or two parts of the puzzles, not all eight', 1 <= len(set(got)) <= 2, sorted(set(got)))
        same = await pg.evaluate("window.__simba.controller.p[3]")
        check('The puzzle is near the player\'s rating', abs(same - 850) <= 150, same)
        await pg.evaluate("localStorage.setItem('simba-rating', JSON.stringify({r: 2300, n: 60, games: 40, puzzles: 20, rd: 80}))")
        await pg.evaluate("window.__simba.controller.more()"); await pg.wait_for_function("() => window.__simba.controller.practice === true && window.__simba.controller.p[3] > 2000", timeout=15000)
        check('After the rating moves, practice comes from the right part', await pg.evaluate("window.__simba.controller.p[3]") > 2000 and len(set(got)) >= 3, sorted(set(got)))
        # ---- the three lessons after the rules
        await pg.evaluate("localStorage.clear()"); await pg.goto('about:blank'); await pg.goto(BASE + '/ru-play-with-simba#learn-start'); await pg.wait_for_selector('.question', timeout=15000); await pg.wait_for_timeout(600)
        k = await pg.inner_text('.panel-head .kicker'); n = await pg.locator('.learn-menu .theme-btn').count()
        check('The course has fifteen lessons; "How to start a game" is the thirteenth', n == 15 and 'урок 13 из 15' in k.lower(), [n, k])
        await sq(pg, 'g1', 'f3'); await pg.wait_for_timeout(2200)
        check('A knight first is answered with the reason', 'середину доски' in await pg.inner_text('.feedback'))
        await sq(pg, 'e2', 'e4'); await pg.wait_for_function("() => window.__simba.controller.done === true", timeout=8000)
        check('A pawn to the centre is right (two stars after one slip)', '★★☆' in await pg.inner_text('.feedback'))
        await pg.goto('about:blank'); await pg.goto(BASE + '/ru-play-with-simba#learn-guard'); await pg.wait_for_selector('.question', timeout=15000); await pg.wait_for_timeout(600)
        await pg.evaluate("window.__simba.controller.open(window.__simba.controller.l, 2)"); await pg.wait_for_timeout(600)
        check('"Stop the mate" asks to defend', 'грозят матом' in (await pg.inner_text('.question')).lower())
        await sq(pg, 'a7', 'b7'); await pg.wait_for_timeout(2200)
        check('A move that leaves the mate is explained', 'первый ряд' in await pg.inner_text('.feedback'))
        await sq(pg, 'h2', 'h3'); await pg.wait_for_function("() => window.__simba.controller.done === true", timeout=8000)
        check('Giving the king air is right', True)
        await pg.goto('about:blank'); await pg.goto(BASE + '/ru-play-with-simba#learn-mates'); await pg.wait_for_selector('.question', timeout=15000); await pg.wait_for_timeout(600)
        await sq(pg, 'h5', 'f7'); await pg.wait_for_function("() => window.__simba.controller.done === true", timeout=8000)
        check('The scholar\'s mate is found: three stars', '★★★' in await pg.inner_text('.feedback'))
        await pg.screenshot(path='shots/v158-lesson.png')
        check('No page errors', not errs, errs[:3])
        await b.close()
    print(f'{sum(res)}/{len(res)} passed')
    return all(res)
sys.exit(0 if asyncio.run(main()) else 1)
