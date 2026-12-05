# Which browser the browser checks run in: BROWSER=chromium (default) or BROWSER=webkit (Safari's engine).
# Every page's script errors are collected and printed at the end, so a check that stops early still says why.
import os, atexit
NAME = os.environ.get('BROWSER', 'chromium')
PDF = NAME == 'chromium'          # printing to PDF exists only in Chromium
ERRS = []
atexit.register(lambda: ERRS and print('BROWSER ERRORS:', *ERRS[:25], sep='\n  '))

async def launch(p, system_chrome=False):
    if NAME == 'webkit':
        b = await p.webkit.launch()
    elif system_chrome and os.path.exists('/usr/bin/google-chrome'):
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    else:
        b = await p.chromium.launch()
    original = b.new_page
    async def new_page(*a, **k):
        pg = await original(*a, **k)
        pg.on('pageerror', lambda e: ERRS.append('page: ' + str(e)[:300]))
        pg.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and ERRS.append('console: ' + m.text[:300]))
        return pg
    b.new_page = new_page
    return b
