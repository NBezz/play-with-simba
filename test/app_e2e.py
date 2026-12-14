# The store app's copy of the game (mobile/www, made by scripts/app-www.mjs), run in a browser with a stand-in for
# the phone's native side (window.Capacitor with Haptics, LocalNotifications and Browser that only record calls).
# Checks that the game plays from its own files, that links leave the app only after the grown-ups' sum, that site
# pictures come from the site, that the donation link and the install button are gone, and the daily reminder.
import asyncio, sys, os, subprocess, json, time, re
from playwright.async_api import async_playwright
from browser import launch
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WWW = os.path.join(ROOT, 'mobile', 'www'); PORT = 4175; BASE = f'http://localhost:{PORT}'
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info)
NATIVE = """
window.__calls = [];
const rec = (p, m) => (...a) => { window.__calls.push([p, m, JSON.parse(JSON.stringify(a))]); return Promise.resolve(m === 'requestPermissions' ? {display: 'granted'} : {}); };
window.Capacitor = {isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: {
  Haptics: {impact: rec('Haptics', 'impact'), notification: rec('Haptics', 'notification')},
  LocalNotifications: {requestPermissions: rec('LN', 'requestPermissions'), schedule: rec('LN', 'schedule'), cancel: rec('LN', 'cancel'), addListener: rec('LN', 'addListener')},
  Browser: {open: rec('Browser', 'open')},
  Preferences: {set: (o) => { window.__calls.push(['Prefs', 'set', [o.key]]); localStorage.setItem('__native_' + o.key, o.value); return Promise.resolve(); },
                get: (o) => Promise.resolve({value: localStorage.getItem('__native_' + o.key)})},
  App: {addListener: (ev, fn) => { (window.__app = window.__app || {})[ev] = fn; return Promise.resolve({remove() {}}); }, minimizeApp: rec('App', 'minimizeApp')},
  Share: {share: rec('Share', 'share')},
  SystemBars: {setStyle: rec('SystemBars', 'setStyle')},
  SplashScreen: {hide: rec('SplashScreen', 'hide')}}};
"""
async def main():
    if not os.path.exists(os.path.join(WWW, 'index.html')):
        subprocess.run(['node', os.path.join(ROOT, 'scripts', 'app-www.mjs')], check=True)
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=WWW, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    try:
        async with async_playwright() as p:
            b = await launch(p)
            pg = await b.new_page(viewport={'width': 402, 'height': 874}, has_touch=True, locale='ru-RU')
            ctx = pg.context
            await ctx.add_init_script(NATIVE)
            site_req = []
            ctx.on('request', lambda r: site_req.append(r.url) if 'tsamerethashivyon.com' in r.url else None)
            async def block(route): await route.fulfill(status=404, body='')
            await ctx.route('https://tsamerethashivyon.com/**', block)
            errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(BASE + '/index.html'); await pg.wait_for_url(re.compile(r'ru-play-with-simba\.html'), timeout=10000); await pg.wait_for_timeout(1200)
            check('The first page opens the phone\'s language', pg.url.endswith('/ru-play-with-simba.html'), pg.url)
            check('The page knows it is in the app', await pg.evaluate("document.documentElement.dataset.app") == 'ios')
            check('No donation link and no install button in the app', await pg.evaluate("[...document.querySelectorAll('.support-link,[data-give]')].every(e => getComputedStyle(e).display === 'none') && document.querySelector('#install-toggle').hidden"))
            check('No offline worker in the app', await pg.evaluate("navigator.serviceWorker ? navigator.serviceWorker.getRegistrations().then(r => r.length) : 0") == 0)
            imgs = await pg.evaluate("[...document.querySelectorAll('.story img')].map(i => i.getAttribute('src'))")
            check('Pictures from the club\'s site are asked from the site', imgs and all(s.startswith('https://tsamerethashivyon.com/assets/') for s in imgs if 'assets' in s), imgs[:3])
            # a link to the site: the sum first, a wrong answer goes nowhere, the right one opens the site outside the app
            await pg.evaluate("document.querySelector('#story-coach-teacher a.button').scrollIntoView()")
            await pg.click('#story-coach-teacher a.button'); await pg.wait_for_selector('.grown-up-gate')
            q = await pg.inner_text('.grown-up-gate p'); a, bb = map(int, re.findall(r'(\d+) × (\d+)', q)[0])
            check('A link to the site asks the grown-ups\' sum and stays in the app', pg.url.endswith('/ru-play-with-simba.html'), pg.url)
            await pg.click(f'.grown-up-gate .gate-choices button:not(:text-is("{a*bb}"))'); await pg.wait_for_timeout(200)
            opened = await pg.evaluate("window.__calls.filter(c => c[0] === 'Browser')")
            check('A wrong answer opens nothing', not opened and not await pg.is_visible('.grown-up-gate'), opened)
            await pg.click('#story-coach-teacher a.button'); await pg.wait_for_selector('.grown-up-gate')
            q = await pg.inner_text('.grown-up-gate p'); a, bb = map(int, re.findall(r'(\d+) × (\d+)', q)[0])
            await pg.click(f'.grown-up-gate .gate-choices button:text-is("{a*bb}")'); await pg.wait_for_timeout(200)
            opened = await pg.evaluate("window.__calls.filter(c => c[0] === 'Browser').map(c => c[2][0].url)")
            check('The right answer opens the coach\'s page on the site, outside the app', opened == ['https://tsamerethashivyon.com/ru-chess-iskhakov'], opened)
            # the language switch stays inside the app
            await pg.click('.langs a[lang=he]'); await pg.wait_for_url(re.compile(r'he-play-with-simba\.html'), timeout=8000)
            check('Switching language stays in the app and is remembered', await pg.evaluate("localStorage.getItem('simba-app-lang')") == 'he')
            await pg.goto(BASE + '/index.html'); await pg.wait_for_url(re.compile(r'he-play-with-simba\.html'), timeout=8000)
            await pg.click('.langs a[lang=ru]'); await pg.wait_for_url(re.compile(r'ru-play-with-simba\.html'), timeout=8000); await pg.wait_for_timeout(800)
            # a game from the app's own files, with a tap of the phone on the move
            await pg.goto(BASE + '/ru-play-with-simba.html#play'); await pg.wait_for_selector('label.choice:has(input[value=novice])', timeout=10000)
            await pg.click('label.choice:has(input[value=novice])'); await pg.click('text=Начать партию'); await pg.wait_for_timeout(1500)
            await pg.wait_for_function("() => window.__simba?.board.interactive && !document.documentElement.dataset.vt")
            await pg.tap('#board-host .square[data-square="e2"]')
            await pg.wait_for_selector('#board-host .square[data-square="e2"][data-selected]')
            await pg.tap('#board-host .square[data-square="e4"]')
            await pg.wait_for_function("() => window.__simba.controller.chess.history()[0] === 'e4'")
            await pg.wait_for_function("() => window.__simba.controller.chess.history().length >= 2", timeout=20000)
            taps = await pg.evaluate("window.__calls.filter(c => c[0] === 'Haptics').length")
            check('A game plays from the app\'s own files, and the phone taps with the move', taps >= 1, taps)
            await pg.goto('about:blank'); await pg.goto(BASE + '/ru-play-with-simba.html#daily'); await pg.wait_for_selector('.question', timeout=15000)
            check('The puzzle of the day works from the app\'s files', len(await pg.inner_text('.question')) > 3)
            # the reminder of the day's puzzle
            await pg.goto('about:blank'); await pg.goto(BASE + '/ru-play-with-simba.html#play'); await pg.wait_for_timeout(1200)
            await pg.click('#style-toggle'); await pg.wait_for_selector('.reminder-row select')
            await pg.select_option('.reminder-row select', '17'); await pg.wait_for_timeout(400)
            sch = await pg.evaluate("window.__calls.filter(c => c[1] === 'schedule').map(c => c[2][0].notifications[0])")
            check('The reminder is set for 17:00 every day, in the page\'s language', sch and sch[-1]['schedule']['on'] == {'hour': 17, 'minute': 0} and 'задач' in sch[-1]['title'].lower(), sch)
            await pg.select_option('.reminder-row select', ''); await pg.wait_for_timeout(300)
            check('It can be switched off', await pg.evaluate("localStorage.getItem('simba-reminder')") is None)
            # v164: the phone side
            await pg.goto('about:blank'); await pg.goto(BASE + '/ru-play-with-simba.html#play'); await pg.wait_for_timeout(1500)
            check('The launch picture is taken away once the game is drawn', await pg.evaluate("window.__calls.some(c => c[0] === 'SplashScreen')"))
            st = await pg.evaluate("window.__calls.filter(c => c[0] === 'SystemBars').map(c => c[2][0].style)")
            check('The clock bar follows the look of the game', bool(st), st)
            await pg.evaluate("window.__app.backButton()"); await pg.wait_for_timeout(500)
            check('Android back: from a screen of the game to the first screen', await pg.evaluate("document.querySelector('#simba-app').dataset.mode") == 'home')
            await pg.evaluate("window.__app.backButton()"); await pg.wait_for_timeout(200)
            check('Android back on the first screen puts the app aside', await pg.evaluate("window.__calls.some(c => c[1] === 'minimizeApp')"))
            share = "window.__shared = navigator.share({title:'T',text:'x',url:'https://tsamerethashivyon.com/play-with-simba'}).then(() => 'sent', e => e.name); 0"
            await pg.evaluate(share)
            check('No system share before approval', await pg.locator('.grown-up-gate').count() == 1 and not await pg.evaluate("window.__calls.some(c => c[0] === 'Share')"))
            await pg.evaluate("window.__app.backButton()")
            check('Android back cancels sharing', await pg.evaluate("window.__shared") == 'AbortError' and not await pg.evaluate("window.__calls.some(c => c[0] === 'Share')"))
            await pg.evaluate(share)
            q = await pg.inner_text('.grown-up-gate p'); a, bb = map(int, re.findall(r'(\d+) × (\d+)', q)[0])
            await pg.click(f'.grown-up-gate .gate-choices button:text-is("{a*bb}")')
            check('A single approval shares once', await pg.evaluate("window.__shared") == 'sent' and await pg.evaluate("window.__calls.filter(c => c[0] === 'Share').length") == 1)
            check('Sharing goes to the phone\'s own share sheet', await pg.evaluate("window.__calls.some(c => c[0] === 'Share' && c[2][0].url.includes('play-with-simba'))"))
            # progress: kept in the app's own settings, put back when the phone cleared the page's storage
            await pg.evaluate("localStorage.setItem('simba-wins', '7')"); await pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
            await pg.evaluate("Object.defineProperty(document, 'hidden', {value: true, configurable: true}); document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(300)
            saved = await pg.evaluate("JSON.parse(localStorage.getItem('__native_simba-all') || '{}')")
            check('Progress is copied to the app\'s own settings', saved.get('simba-wins') == '7', list(saved)[:5])
            await pg.evaluate("for (const k of Object.keys(localStorage)) if (k.startsWith('simba-')) localStorage.removeItem(k); sessionStorage.clear()")
            await pg.goto(BASE + '/index.html'); await pg.wait_for_url(re.compile(r'play-with-simba\.html'), timeout=10000); await pg.wait_for_timeout(500)
            check('After the phone cleared the page, the progress comes back', await pg.evaluate("localStorage.getItem('simba-wins')") == '7')
            # a homework link from the coach opens inside the app
            await pg.evaluate("window.__app.appUrlOpen({url: 'https://tsamerethashivyon.com/ru-play-with-simba#daily'})"); await pg.wait_for_timeout(1500)
            check('A link to the game on the site opens the game inside the app', pg.url.endswith('/ru-play-with-simba.html#daily'), pg.url)
            vp = await pg.evaluate("document.querySelector('meta[name=viewport]').content")
            check('No zoom on a double tap, the page reaches under the notch', 'user-scalable=no' in vp and 'viewport-fit=cover' in vp, vp)
            check('No stray selection of the page\'s text', await pg.evaluate("getComputedStyle(document.body).webkitUserSelect || getComputedStyle(document.body).userSelect") == 'none')
            check('Nothing is asked from other sites than the club\'s', all('tsamerethashivyon.com' in u for u in site_req))
            # v165: no internet for the club's photos: Simba the coach stands in, with a line, not an empty frame
            await pg.goto('about:blank'); await pg.goto(BASE + '/ru-play-with-simba.html'); await pg.wait_for_timeout(800)
            await pg.evaluate("document.querySelector('#stories').scrollIntoView()"); await pg.wait_for_timeout(300)
            await pg.evaluate("for (const i of document.querySelectorAll('.story img[loading=lazy]')) i.loading = 'eager'"); await pg.wait_for_timeout(1500)
            off = await pg.evaluate("[...document.querySelectorAll('.story-media.offline')].map(f => [f.querySelector('img').getAttribute('src'), f.querySelector('.fine')?.textContent || ''])")
            check('Offline, the club photos give way to Simba with a note', off and all('simba-coach' in a and 'сети' in b for a, b in off), off[:2])
            # Check the real lesson button and its exact speech request. Isolate the
            # whole speech API: a plain fixture voice is not a native SpeechSynthesisVoice.
            # Install before the feature check that decides whether the button exists.
            await pg.goto('about:blank')
            await pg.add_init_script("""(() => {
              const mock = new EventTarget();
              window.__said = [];
              window.__languages = [{lang:'en-US', localService:true, name:'E'}];
              mock.getVoices = () => window.__languages;
              mock.cancel = () => {};
              mock.speak = u => {
                window.__said.push({lang:u.lang, name:u.voice?.name, text:u.text});
                u.onend?.();
              };
              Object.defineProperty(window, 'speechSynthesis', {configurable:true, value:mock});
              Object.defineProperty(window, 'SpeechSynthesisUtterance', {
                configurable:true, value:class { constructor(text) { this.text = text; } }
              });
            })();""")
            await pg.goto(BASE + '/he-play-with-simba.html#learn-knight')
            await pg.wait_for_selector('.listen:visible')
            expected = await pg.evaluate("""() => {
              return document.querySelector('.listen').closest('.feedback').querySelector('.theme-what').textContent
                + ' ' + document.querySelector('#panel-head .question').textContent + '.';
            }""")
            await pg.click('.listen')
            await pg.wait_for_selector('.mission-banner.failed strong')
            check('Without a Hebrew voice the lesson explains the missing voice', await pg.evaluate("window.__said.length") == 0 and 'קול' in await pg.inner_text('.mission-banner.failed strong'))
            await pg.evaluate("window.__languages = [{lang:'he-IL', localService:true, name:'H'}]; 0")
            await pg.click('.listen')
            await pg.wait_for_function('window.__said.length > 0', timeout=5000)
            said = await pg.evaluate('window.__said')
            check('The lesson requests the Hebrew voice and exact text once (mock)', bool(re.search('[א-ת]', expected)) and said == [{'lang':'he-IL','name':'H','text':expected}], said)
            small = await b.new_page(viewport={'width': 360, 'height': 640})
            for pgname in ('play-with-simba', 'fr-play-with-simba', 'ru-play-with-simba'):
                await small.goto(f'{BASE}/{pgname}.html'); await small.wait_for_timeout(800)
                hgt = await small.evaluate("document.querySelector('.topbar').getBoundingClientRect().height")
                check(f'On a 360 px phone the top bar is one line ({pgname})', hgt < 70, hgt)
            await small.close()
            check('No page errors', not errs, errs[:3])
            await b.close()
    finally:
        srv.terminate()
    print(f'{sum(res)}/{len(res)} passed')
    return all(res)
sys.exit(0 if asyncio.run(main()) else 1)
