# Store screenshots of the app, in the four languages, drawn from the app's own copy of the game (mobile/www) with a
# stand-in for the phone. Two sizes: 1320x2868 (App Store, the 6.9" iPhone that Apple asks for) and 1080x1920
# (Google Play phone). Run after `npm run build` and `node scripts/app-www.mjs`:
#   python3 scripts/store-shots.py            -> store-shots/<lang>/<ios|android>/NN-name.png
import asyncio, os, sys, subprocess, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'test'))
from browser import launch
from browser_preflight import require_gui
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); WWW = os.path.join(ROOT, 'mobile', 'www'); OUT = os.path.join(ROOT, 'store-shots')
PORT = 4177; BASE = f'http://localhost:{PORT}'
PAGES = {'en': 'play-with-simba', 'ru': 'ru-play-with-simba', 'he': 'he-play-with-simba', 'fr': 'fr-play-with-simba'}
SIZES = {'ios': (440, 956), 'android': (360, 640)}   # x3 = 1320x2868 and 1080x1920
NATIVE = """window.Capacitor = {isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: {}};
try { localStorage.setItem('simba-welcome', '1'); } catch (e) {}"""
async def shot(pg, path): await pg.wait_for_timeout(900); await pg.screenshot(path=path)
async def main():
    # the macOS preflight first: on a Mac without a usable GUI session nothing is started, not even the test server
    require_gui()
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=WWW, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    try:
        async with async_playwright() as p:
            b = await launch(p)
            for lang, page in PAGES.items():
                for kind, (w, h) in SIZES.items():
                    d = os.path.join(OUT, lang, kind); os.makedirs(d, exist_ok=True)
                    ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=3, has_touch=True, locale=lang)
                    await ctx.add_init_script(NATIVE)
                    async def block(route): await route.fulfill(status=404, body='')
                    await ctx.route('https://**', block)
                    pg = await ctx.new_page(); url = f'{BASE}/{page}.html'
                    # a plain school day, so that no holiday greeting or decoration dates the store page
                    import datetime; await pg.clock.install(time=datetime.datetime(2026, 11, 18, 16, 0))
                    await pg.goto(url); await pg.wait_for_timeout(1500); await shot(pg, f'{d}/01-home.png')
                    # a game against Simba, a few moves in, with a piece picked up
                    await pg.goto('about:blank'); await pg.goto(url + '#play'); await pg.wait_for_selector('label.choice:has(input[value=novice])', timeout=15000)
                    await pg.click('label.choice:has(input[value=novice])'); await pg.click('#simba-app button.primary.big[type=submit]'); await pg.wait_for_timeout(1500)
                    for fr, to in (('e2', 'e4'), ('g1', 'f3'), ('f1', 'c4')):
                        n = await pg.evaluate("window.__simba.controller.chess.history().length")
                        try:
                            await pg.click(f'#board-host .square[data-square="{fr}"]'); await pg.click(f'#board-host .square[data-square="{to}"]')
                            await pg.wait_for_function(f"() => window.__simba.controller.chess.history().length >= {n + 2}", timeout=20000)
                        except Exception: break
                    await pg.evaluate("scrollTo(0, 0)"); await pg.click('#board-host .square[data-square="b1"]'); await shot(pg, f'{d}/02-game.png')
                    for i, (hs, name) in enumerate((('#daily', 'daily'), ('#learn-knight', 'lesson'), ('#mate-q', 'mate')), 3):
                        await pg.goto('about:blank'); await pg.goto(url + hs); await pg.wait_for_timeout(2500); await shot(pg, f'{d}/{i:02d}-{name}.png')
                    await ctx.close()
                    print(lang, kind, 'done')
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
