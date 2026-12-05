# The installable app: the manifest, the service worker, and the game working with the network switched off.
import asyncio, sys, json, subprocess, os, time
from playwright.async_api import async_playwright
from browser import launch, NAME
# its own small server, so that 'no connection' can be real: the server is stopped, not emulated
BASE = 'http://localhost:4174'
DIST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dist')
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info)
async def main():
    async with async_playwright() as p:
        server = subprocess.Popen([sys.executable, '-m', 'http.server', '4174', '--directory', DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        time.sleep(1.5)
        b = await launch(p)
        ctx = await b.new_context(viewport={'width': 390, 'height': 844})
        await ctx.add_init_script("try { sessionStorage.setItem('simba-sw', '1'); } catch {}")
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('requestfailed', lambda r: 'giving' in r.url or print('  failed:', r.url[-60:], r.failure)); pg.on('console', lambda m: m.type == 'error' and print('  console:', m.text[:200]))
        await pg.goto(BASE + '/ru-play-with-simba.html'); await pg.wait_for_timeout(500)
        man = await pg.evaluate("fetch(document.querySelector('link[rel=manifest]').href).then(r => r.json())")
        check('Manifest: name, own start address, icons', man['short_name'] == 'Симба' and man['start_url'].startswith('/ru-play-with-simba') and man['scope'] == '/ru-play-with-simba' and len(man['icons']) == 3, man)
        ok = await pg.evaluate("Promise.all((%s).map(i => fetch(i.src).then(r => r.ok)))" % json.dumps(man['icons']))
        check('Icons are served', all(ok), ok)
        scope = await pg.evaluate("navigator.serviceWorker.ready.then(r => r.scope)")
        check('Worker registered for this page only', scope.endswith('/ru-play-with-simba'), scope)
        await pg.wait_for_function("() => caches.keys().then(async ks => { const k = ks.find(x => x.startsWith('simba-')); return !!k && (await (await caches.open(k)).keys()).length >= 66; })", timeout=90000)
        await pg.reload(); await pg.wait_for_function("() => !!navigator.serviceWorker.controller", timeout=10000)
        await pg.wait_for_timeout(1500)
        # no network from here on
        server.terminate(); server.wait(timeout=10)
        await pg.reload(); await pg.wait_for_selector('[data-start=learn]', timeout=15000)
        check('The page opens offline', await pg.is_visible('[data-start=daily]'))
        await pg.click('[data-start=daily]'); await pg.wait_for_selector('.learn-entry', timeout=20000)
        check('Puzzle of the day loads offline (lazy data from the kept copy)', (await pg.inner_text('.question')) != '')
        await pg.goto(BASE + '/ru-play-with-simba.html#play'); await pg.wait_for_selector('text=Начать партию', timeout=15000)
        await pg.click('label.choice:has(input[value=novice])'); await pg.click('text=Начать партию'); await pg.wait_for_timeout(1200)
        await pg.click('#board-host .square[data-square="e2"]'); await pg.click('#board-host .square[data-square="e4"]')
        try: await pg.wait_for_function("() => window.__simba.controller.chess.history().length >= 2", timeout=20000)
        except Exception: pass
        st = await pg.evaluate("({h: window.__simba.controller.chess.history(), busy: window.__simba.bot.busy, mode: document.getElementById('simba-app').dataset.mode, phase: document.getElementById('simba-app').dataset.phase})")
        check('A game against Simba offline: the engine answers', len(st['h']) >= 2, st)
        check('No page errors', not errs, errs[:3])
        await b.close()
    print(f'{sum(res)}/{len(res)} passed')
    return all(res)
sys.exit(0 if asyncio.run(main()) else 1)
