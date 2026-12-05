# Which browser the browser checks run in: BROWSER=chromium (default) or BROWSER=webkit (Safari's engine).
# Every page's script errors are collected and printed at the end, so a check that stops early still says why.
import os, atexit
NAME = os.environ.get('BROWSER', 'chromium')
PDF = NAME == 'chromium'          # printing to PDF exists only in Chromium
ERRS = []
# headless WebKit on a CI machine draws without a graphics card: frames and timers run several times slower,
# so waits stretch and conditions are polled by the clock instead of by animation frames
SLOW = float(os.environ.get('SLOW', 3 if NAME == 'webkit' else 1))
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
        if SLOW != 1:
            wait, until = pg.wait_for_timeout, pg.wait_for_function
            pg.wait_for_timeout = lambda ms: wait(ms * SLOW)
            pg.wait_for_function = lambda expr, *aa, **kk: until(expr, *aa, **{'polling': 100, **kk, 'timeout': kk.get('timeout', 8000) * SLOW})
        if NAME == 'webkit':
            # without a graphics card WebKit now and then stops reporting an element as "still" and a press waits forever;
            # a press that timed out did not happen, so it is tried again in short slices inside the same 30 seconds
            press = pg.click
            async def click(sel, **kk):
                if 'timeout' in kk: return await press(sel, **kk)
                for n in range(5):
                    # after two tries the press is made without waiting for the "still" report (which needs animation
                    # frames this browser may not be giving); it is still a real press on the element, and the check
                    # that follows still decides whether the game did the right thing
                    try: return await press(sel, timeout=6000, **({'force': True} if n >= 2 else {}), **kk)
                    except Exception as e:
                        if n == 4 or 'Timeout' not in str(e): raise
            pg.click = click
        pg.on('pageerror', lambda e: ERRS.append('page: ' + str(e)[:300]))
        pg.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and ERRS.append('console: ' + m.text[:300]))
        return pg
    b.new_page = new_page
    return b
