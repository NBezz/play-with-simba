# Browser checks of version 159: homework made from a pupil's weak spots, theme puzzles one theme at a time.
# (Hebrew on a phone is in rtl_e2e.py.)
import asyncio, sys, json, base64
from playwright.async_api import async_playwright
from browser import launch
BASE = 'http://localhost:4173'
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info)
def b64(o): return base64.urlsafe_b64encode(json.dumps(o, ensure_ascii=False).encode()).decode().rstrip('=')
async def main():
    async with async_playwright() as p:
        b = await launch(p)
        pg = await b.new_page(viewport={'width': 1280, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        got = []
        pg.on('request', lambda r: got.append(r.url.split('/')[-1].split('?')[0]) if '/theme-' in r.url else None)
        # ---- a theme fetches its own part only
        await pg.goto(BASE + '/ru-play-with-simba#daily'); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_selector('.theme-grid .theme-btn', timeout=15000); await pg.wait_for_timeout(500)
        n = await pg.locator('.theme-train:not(.mate-train):not(.learn-menu) .theme-grid .theme-btn').count()
        check('The list of themes needs only the small index', 'theme-index.js' in got and not any(x.startswith('theme-') and x != 'theme-index.js' for x in got) and n >= 16, [sorted(set(got)), n])
        await pg.click('.theme-btn:has-text("Вилка")'); await pg.wait_for_function("() => window.__simba.controller.theme === 'fork'", timeout=10000)
        parts = sorted(set(x for x in got if x != 'theme-index.js'))
        check('Opening "Fork" fetches the fork puzzles and nothing else', parts == ['theme-fork.js'] and 'вилк' in (await pg.inner_text('.panel-head .kicker')).lower(), parts)
        # ---- homework from the weak spots in a pupil's summary
        report = {'v': 1, 'k': 'report', 'd': '2026-12-01', 'r': 950, 'rd': 110, 'n': 14, 'w': {'hw': 3, 'clean': 1}, 'g': {'w': 2, 'd': 0, 'l': 4},
                  'e': {'games': 3, 'hung': 5, 'missed': 1, 'b': 6}, 'hw': [], 'own': [0, 0, 0], 'rep': 0, 's': [1, 2], 'c': [9, 15], 'ch': [[9, 2, 4]], 'cs': [3, 3, 2, 2, 4, 3, 3, 5, 3]}
        await pg.goto('about:blank'); await pg.goto(BASE + '/ru-play-with-simba#report=j' + b64(report)); await pg.wait_for_selector('.report-dialog', timeout=10000)
        check('The summary offers homework from the weak spots', await pg.is_visible('[data-weak]') and 'Шесть позиций' in await pg.inner_text('.weak-box'))
        await pg.click('[data-weak]'); await pg.wait_for_function("() => document.querySelector('#simba-app').dataset.mode === 'coach' && window.__simba.controller && window.__simba.controller.items && window.__simba.controller.items.length", timeout=15000)
        d = await pg.evaluate("({title: window.__simba.controller.title, items: window.__simba.controller.items, date: window.__simba.controller.date})")
        tasks = sorted(set(x[1] for x in d['items']))
        check('Six positions land in the coach\'s draft, named by what goes wrong', len(d['items']) == 6 and d['title'].startswith('Работа над ошибками:') and 'Незащищённая фигура' in d['title'] and len(d['title']) <= 60, d['title'])
        check('Hanging pieces give "gain the advantage", missed mates give "mate in one"', tasks == ['a', 'm1'], tasks)
        legal = await pg.evaluate("window.__simba.controller.items.every(([fen, task]) => /^[1-8pnbrqkPNBRQK\\/]+ [wb]$/.test(fen))")
        link = await pg.evaluate("[...document.querySelectorAll('#panel input[readonly]')].map(i => i.value).find(v => v.includes('#hw='))")
        check('The draft is a ready homework link the coach can still change', legal and bool(link) and await pg.locator('.coach-items li').count() == 6)
        pupil = await b.new_page(viewport={'width': 390, 'height': 844}); pupil.on('pageerror', lambda e: errs.append(str(e)))
        await pupil.goto(link); await pupil.wait_for_selector('.question', timeout=10000)
        check('A pupil opens it as homework', 'Работа над ошибками' in await pupil.inner_text('.question') and 'из 6' in await pupil.inner_text('.panel-head .meta'))
        await pupil.close()
        # a summary with nothing wrong in it still gives a sensible set
        await pg.goto('about:blank'); await pg.goto(BASE + '/ru-play-with-simba#report=j' + b64({**report, 'e': {'games': 0}, 'ch': []})); await pg.wait_for_selector('[data-weak]'); await pg.click('[data-weak]')
        await pg.wait_for_function("() => document.querySelector('#simba-app').dataset.mode === 'coach' && window.__simba.controller.items && window.__simba.controller.items.length === 6", timeout=15000)
        mix = await pg.evaluate("[window.__simba.controller.title, [...new Set(window.__simba.controller.items.map(x => x[1]))].sort().join(',')]")
        check('With no clear weak spot the set mixes mates and tactics', mix[0].startswith('Работа над ошибками: Мат в один ход') and mix[1] == 'a,m1', mix)
        check('The version is 159 or later', int(await pg.evaluate("window.__simba.version")) >= 159)
        check('No page errors', not errs, errs[:3])
        await b.close()
    print(f'{sum(res)}/{len(res)} passed')
    return all(res)
sys.exit(0 if asyncio.run(main()) else 1)
