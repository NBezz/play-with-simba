# Which browser the browser checks run in: BROWSER=chromium (default) or BROWSER=webkit (Safari's engine).
# Every page's script errors are collected and printed at the end, so a check that stops early still says why.
import os, atexit, time, collections
from browser_preflight import require_gui
NAME = os.environ.get('BROWSER', 'chromium')
PDF = NAME == 'chromium'          # printing to PDF exists only in Chromium
ERRS = []
# headless WebKit on a CI machine draws without a graphics card: frames and timers run several times slower,
# so waits stretch and conditions are polled by the clock instead of by animation frames
SLOW = float(os.environ.get('SLOW', 3 if NAME == 'webkit' else 1))
atexit.register(lambda: ERRS and print('BROWSER ERRORS:', *ERRS[:25], sep='\n  '))
# Diagnosis (SIMBA_DIAG=1): once a second every page reports what it is doing (frames drawn, how late its timer fired,
# where the game is), every press is logged with its outcome, and the last lines are printed when the check ends.
# This is how a stall in a browser we cannot run by hand is looked at afterwards.
DIAG = os.environ.get('SIMBA_DIAG') == '1'
LOG = collections.deque(maxlen=90); T0 = time.time()
def note(text): LOG.append(f'{time.time() - T0:7.1f}s {text}')
if DIAG: atexit.register(lambda: print('DIAGNOSIS (last lines):', *LOG, sep='\n  '))
BEAT = """(() => { let frames = 0, due = performance.now() + 1000; const tick = () => { frames++; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  setInterval(() => { const now = performance.now(), late = Math.round(now - due); due = now + 1000; let c = null; try { c = window.__simba && window.__simba.controller; } catch {}
    console.debug('BEAT ' + JSON.stringify({f: frames, late, hash: location.hash.slice(0, 18), lite: document.documentElement.dataset.lite || '', hidden: document.hidden,
      anim: document.getAnimations ? document.getAnimations().length : -1, c: c ? {l: c.l, i: c.i, done: c.done, busy: c.busy, moves: c.moves, fen: c.chess && c.chess.fen().split(' ')[0]} : null, inter: window.__simba ? window.__simba.board.interactive : null}));
    frames = 0; }, 1000); })()"""


async def launch(p, system_chrome=False):
    require_gui()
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
        # SIMBA_SOUND=off: the game starts with its sound switched off (the player's own setting, set before the page's
        # script runs). Used to find out whether a stall comes from the browser's sound machinery.
        if os.environ.get('SIMBA_SOUND') == 'off': await pg.add_init_script("try { localStorage.setItem('simba-sound', 'off'); } catch {}")
        if DIAG:
            await pg.add_init_script(BEAT)
            pg.on('console', lambda m: m.type == 'debug' and m.text.startswith('BEAT ') and note(m.text[5:]))
            pg.on('crash', lambda: note('PAGE CRASHED')); pg.on('close', lambda: note('page closed'))
            pg.on('pageerror', lambda e: note('page error: ' + str(e)[:200]))
        if NAME == 'webkit':
            # without a graphics card WebKit now and then stops reporting an element as "still" and a press waits forever;
            # a press that timed out did not happen, so it is tried again in short slices inside the same 30 seconds
            press = pg.click
            async def click(sel, **kk):
                if 'timeout' in kk: return await press(sel, **kk)
                note('press ' + sel[-40:])
                for n in range(5):
                    # after two tries the press is made without waiting for the "still" report (which needs animation
                    # frames this browser may not be giving); it is still a real press on the element, and the check
                    # that follows still decides whether the game did the right thing
                    try: return await press(sel, timeout=6000, **({'force': True} if n >= 2 else {}), **kk)
                    except Exception as e:
                        note(f'press try {n + 1} failed: ' + str(e).split('\n')[0][:120])
                        if n == 4 or 'Timeout' not in str(e): raise
            pg.click = click
        pg.on('pageerror', lambda e: ERRS.append('page: ' + str(e)[:300]))
        # a page that dies (the browser's page process crashed) says where it was and when, in every run, not only in diagnosis
        def died(where=pg):
            msg = f'PAGE CRASHED at {time.time() - T0:.0f}s on {where.url[:120]}'; ERRS.append(msg); print(msg, flush=True)
        pg.on('crash', lambda *_: died())
        pg.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and ERRS.append('console: ' + m.text[:300]))
        return pg
    b.new_page = new_page
    return b
