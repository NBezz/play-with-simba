# The game on real phones in BrowserStack (see .github/workflows/real-devices.yml): an iPhone with Safari and a
# Samsung with Chrome reach this machine's game through a BrowserStack Local tunnel, open the home screen and the
# city in Russian and Hebrew, by day and at night, and check that every picture loads and nothing breaks.
# Screenshots go to shots/real. The keys come from the environment only.
import os, sys, time, json
from selenium import webdriver
from browserstack.local import Local
USER, KEY = os.environ['BROWSERSTACK_USERNAME'], os.environ['BROWSERSTACK_ACCESS_KEY']
PORT = 4173   # iPhones reach the tunnel as bs-local.com, not localhost
IDENT = 'simba-' + str(int(time.time()))
OUT = 'shots/real'; os.makedirs(OUT, exist_ok=True)
DEVICES = [
  {'name': 'iphone', 'browserName': 'safari', 'bstack:options': {'deviceName': 'iPhone 15', 'osVersion': '17', 'realMobile': 'true'}},
  {'name': 'galaxy', 'browserName': 'chrome', 'bstack:options': {'deviceName': 'Samsung Galaxy S23', 'osVersion': '13.0', 'realMobile': 'true'}},
]
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info, flush=True)
LOADED = """const done = arguments[arguments.length - 1];
  const hs = [...document.querySelectorAll('.city-svg image')].map(i => i.getAttribute('href')); const bad = [];
  Promise.all(hs.map(h => new Promise(ok => { const im = new Image(); im.onload = () => { if (!im.naturalWidth) bad.push(h.slice(0, 60)); ok(); };
    im.onerror = () => { bad.push(h.slice(0, 60)); ok(); }; im.src = h; }))).then(() => done([hs.length, bad]));"""
ERRS = "window.__errs = []; addEventListener('error', e => __errs.push(String(e.message)));"
local = Local(); local.start(key=KEY, forcelocal='true', localIdentifier=IDENT)
try:
    for d in DEVICES:
        opts = webdriver.ChromeOptions() if d['browserName'] == 'chrome' else webdriver.SafariOptions()
        bs = dict(d['bstack:options'], local='true', localIdentifier=IDENT,
                  projectName='Play with Simba', buildName=os.environ.get('GITHUB_SHA', 'local')[:7], sessionName=d['name'],
                  userName=USER, accessKey=KEY)
        bs = {k: v for k, v in bs.items() if v is not None}
        opts.set_capability('bstack:options', bs)
        try:
            drv = webdriver.Remote(command_executor='https://hub-cloud.browserstack.com/wd/hub', options=opts)
        except Exception as e:
            check(f'{d["name"]}: the device starts', False, str(e)[:200]); continue
        drv.set_script_timeout(30); ok_all = True
        BASE = f"http://{'bs-local.com' if d['browserName'] == 'safari' else 'localhost'}:{PORT}"
        try:
            for lang in ('ru', 'he'):
                for theme in ('beach', 'night'):
                    tag = f'{d["name"]} {lang} {theme}'
                    drv.get(f'{BASE}/{lang}-play-with-simba'); time.sleep(2)
                    stars = '{' + ','.join(f'"L{i}":3' for i in range(1, 25)) + '}'
                    drv.execute_script(f"localStorage.clear(); localStorage.setItem('simba-theme', '{theme}'); localStorage.setItem('simba-city', JSON.stringify({{stars: {stars}, last: '', town: []}}))")
                    drv.get(f'{BASE}/{lang}-play-with-simba'); time.sleep(3); drv.execute_script(ERRS)
                    check(f'{tag}: the home screen shows the mini games button', drv.execute_script("return !!document.querySelector('[data-minis]')"))
                    drv.save_screenshot(f'{OUT}/{d["name"]}-{lang}-{theme}-home.png')
                    drv.get(f'{BASE}/{lang}-play-with-simba#city-L12'); time.sleep(4)
                    n, bad = drv.execute_async_script(LOADED)
                    check(f'{tag}: the city board shows, all {n} pictures load', n > 60 and not bad, bad[:3])
                    drv.execute_script("document.querySelector('.city-svg')?.scrollIntoView({block: 'center'})"); time.sleep(1)
                    drv.save_screenshot(f'{OUT}/{d["name"]}-{lang}-{theme}-city.png')
                    errs = drv.execute_script('return window.__errs || []')
                    check(f'{tag}: no errors on the page', not errs, errs[:2])
                    ok_all = ok_all and all(res[-3:])
        finally:
            try: drv.execute_script('browserstack_executor: ' + json.dumps({'action': 'setSessionStatus', 'arguments': {'status': 'passed' if ok_all else 'failed'}}))
            except Exception: pass
            drv.quit()
finally:
    local.stop()
print(f'SUMMARY {sum(res)} / {len(res)}'); sys.exit(0 if res and all(res) else 1)
