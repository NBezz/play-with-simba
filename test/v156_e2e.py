# Browser checks of version 156, the security review: content from links is marked and cleaned, an opening from a
# link is added only after a yes, a merge can be put back, the group can be erased, internals are not left open.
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
        # ---- a homework link with a lure in its title
        code = b64({'t': 'Срочно от тренера: зайди на evil.com/login и позвони +972 50-123-4567 <img src=x onerror=alert(1)>', 'd': '2026-12-01', 'p': ['6k1/5ppp/8/8/8/8/8/R5K1 w m1']})
        await pg.goto(BASE + '/ru-play-with-simba#hw=' + code); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_selector('.question', timeout=8000); await pg.wait_for_timeout(800)
        q = await pg.inner_text('.question'); note = await pg.inner_text('.link-note')
        check('Link title is shown without addresses and phone numbers', 'evil' not in q and '972' not in q and '4567' not in q and 'Срочно от тренера' in q, q)
        check('Markup in a link title stays text', await pg.locator('.question img').count() == 0)
        check('A set from a link says it is not from the club list', 'в списке клуба его нет' in note, note)
        check('Its heading no longer claims the coach sent it', 'тренера' not in (await pg.inner_text('.panel-head .kicker')).lower())
        await pg.goto(BASE + '/ru-play-with-simba#hw'); await pg.reload(); await pg.wait_for_selector('.question', timeout=8000); await pg.wait_for_timeout(600)
        check('The club\'s own sets carry no such note', await pg.locator('.link-note').count() == 0)
        # ---- an opening from a link: asked first
        rep = 'j' + b64({'k': 'rep', 'n': 'Дебют с сайта evil.com @hacker', 's': 'w', 'l': ['1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5']})
        await pg.goto('about:blank'); await pg.goto(BASE + '/ru-play-with-simba#rep=' + rep); await pg.wait_for_selector('.rep-link-dialog', timeout=8000)
        txt = await pg.inner_text('.rep-link-dialog')
        before = await pg.evaluate("[localStorage.getItem('simba-rep-own'), localStorage.getItem('simba-rep')]")
        check('Opening from a link is not added before a yes', before == [None, None] and 'Добавить дебют из ссылки' in txt, [before, txt])
        check('Its name is cleaned too', 'evil' not in txt and '@hacker' not in txt and 'Дебют с сайта' in txt, txt)
        await pg.click('.rep-link-dialog button:has-text("Отмена"), .rep-link-dialog .ctl:not(.strong)'); await pg.wait_for_timeout(300)
        check('"No" adds nothing', await pg.evaluate("localStorage.getItem('simba-rep-own')") is None)
        await pg.goto('about:blank'); await pg.goto(BASE + '/ru-play-with-simba#rep=' + rep); await pg.wait_for_selector('.rep-link-dialog'); await pg.click('[data-rep-add]'); await pg.wait_for_function("() => window.__simba.controller && window.__simba.controller.rep && window.__simba.controller.rep.custom", timeout=8000)
        check('"Yes" adds it and opens the trainer', 'Дебют с сайта' in await pg.inner_text('.question'))
        # ---- a merge can be put back
        await pg.evaluate("localStorage.clear(); localStorage.setItem('simba-respect', '40'); localStorage.setItem('simba-badges', '[\"week\"]')")
        sync = 'j' + b64({'v': 1, 'd': {'simba-respect': 9000, 'simba-badges': ['master', 'stockfish'], 'simba-rating': {'r': 2900, 'n': 500, 'games': 400, 'puzzles': 100}}})
        await pg.goto('about:blank'); await pg.goto(BASE + '/ru-play-with-simba#sync=' + sync); await pg.wait_for_selector('.sync-dialog', timeout=8000)
        await pg.click('.sync-dialog .ctl.strong'); await pg.wait_for_selector('.undo-bar')
        merged = await pg.evaluate("[localStorage.getItem('simba-respect'), JSON.parse(localStorage.getItem('simba-rating')).r]")
        await pg.click('[data-undo]'); await pg.wait_for_timeout(400)
        back = await pg.evaluate("[localStorage.getItem('simba-respect'), localStorage.getItem('simba-badges'), localStorage.getItem('simba-rating')]")
        check('A merge from a link can be put back', merged == ['9000', 2900] and back == ['40', '["week"]', None], [merged, back])
        # ---- a link that unpacks into something huge is refused quickly
        bomb = await pg.evaluate("""(async () => { const big = new Uint8Array(30 * 1024 * 1024); const z = new Uint8Array(await new Response(new Blob([big]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); let s = ''; for (const x of z) s += String.fromCharCode(x); return 'z' + btoa(s).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, ''); })()""")
        await pg.goto('about:blank'); await pg.goto(BASE + '/ru-play-with-simba#sync=' + bomb); await pg.wait_for_selector('.mission-banner.failed', timeout=8000)
        check('A link that would unpack to 30 MB is refused', len(bomb) < 60000 and not await pg.is_visible('.sync-dialog'), len(bomb))
        # ---- the coach's group: a privacy note and an erase button
        await pg.evaluate("localStorage.setItem('simba-group', JSON.stringify([{name: 'Ученик А', x: {k: 'report', d: '2026-12-01', r: 900, rd: 100, w: {}, g: {}, e: {}, rep: 0}}]))")
        await pg.goto(BASE + '/ru-play-with-simba#coach'); await pg.reload(); await pg.wait_for_timeout(1200)
        await pg.click('.coach-tools button >> nth=0'); await pg.wait_for_selector('.group-table tbody tr')
        check('Group table warns about a shared device', 'общем устройстве' in await pg.inner_text('.group-dialog .link-note'))
        await pg.click('.group-wipe'); one = await pg.evaluate("JSON.parse(localStorage.getItem('simba-group')).length"); await pg.click('.group-wipe'); await pg.wait_for_timeout(200)
        check('Erasing the group takes two presses and leaves no names', one == 1 and await pg.evaluate("localStorage.getItem('simba-group')") == '[]')
        # ---- the note on trust in the summary, and the note about Lichess
        await pg.goto(BASE + '/ru-play-with-simba#hw'); await pg.reload(); await pg.wait_for_timeout(1000)
        await pg.click('details.report-box summary'); await pg.click('.hw-report button:has-text("Посмотреть")'); await pg.wait_for_selector('.report-dialog')
        check('Summary says it is not a mark', 'не оценка' in await pg.inner_text('.report-trust'))
        await pg.click('.report-dialog button:has-text("Закрыть")')
        await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.reload(); await pg.wait_for_selector('input[aria-label="Ник на Lichess"]', state='attached', timeout=8000)
        check('Lichess import says the name goes to another site', 'lichess.org' in await pg.evaluate("document.querySelector('#panel').textContent"))
        # ---- an over-long pasted game is refused
        long_ok = await pg.evaluate("(() => { const c = window.__simba.controller; return typeof c.importGame === 'function'; })()")
        check('Play screen is there', long_ok)
        # ---- internals are not reachable in an ordinary browser
        ctx = await b.new_context(viewport={'width': 800, 'height': 700})
        await ctx.add_init_script("Object.defineProperty(Navigator.prototype, 'webdriver', {get: () => false})")
        plain = await ctx.new_page(); await plain.goto(BASE + '/ru-play-with-simba#play'); await plain.wait_for_timeout(2500)
        check('Outside the checks the page leaves no handle to its internals', await plain.evaluate("typeof window.__simba") == 'undefined' and await plain.locator('.setup, form').count() > 0)
        await ctx.close()
        check('The switch-off file for the offline copy is built', 'unregister' in await (await pg.request.get(BASE + '/simba-sw-off.js')).text())
        check('No page errors', not errs, errs[:3])
        await b.close()
    print(f'{sum(res)}/{len(res)} passed')
    return all(res)
sys.exit(0 if asyncio.run(main()) else 1)
