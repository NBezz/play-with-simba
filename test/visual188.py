"""Linux-only Chromium walk of the packaged app, after npm run build:mobile.

Four representative pairs by default. Use --all for all 16 language/size pairs.
--output is a parent directory. Each run gets its own fresh screenshot directory.
"""
import argparse
import asyncio
from contextlib import contextmanager
from datetime import datetime, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from itertools import product
from pathlib import Path
import re
import sys
import tempfile
from threading import Thread

WWW = Path(__file__).resolve().parents[1] / 'mobile' / 'www'
SIZES = [(320, 568), (360, 740), (390, 844), (768, 1024)]
LOCALES = ['ru-RU', 'he-IL', 'en-US', 'fr-FR']
GAMES = ['city', 'color', 'coord', 'echo', 'eye', 'mate', 'stars']
DATE = datetime(2026, 12, 14, 10, tzinfo=timezone.utc)


def expected_code():
    source = WWW.parent / 'android' / 'app' / 'build.gradle'
    codes = re.findall(r'(?m)^\s*versionCode\s+([0-9]+)\s*$', source.read_text(encoding='utf-8'))
    if len(codes) != 1:
        raise ValueError('Expected one Android versionCode')
    return codes[0]


class QuietFiles(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def local_server():
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietFiles, directory=str(WWW))) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f'http://127.0.0.1:{server.server_port}'
        finally:
            server.shutdown()
            thread.join()


# Only a native-platform marker. Never inject puzzle data, buttons or rewards.
BOOT = """
if (location.protocol === 'http:') {
    sessionStorage.setItem('simba-welcome-test', '1');
    window.Capacitor = {isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {}};
    addEventListener('securitypolicyviolation', e => {
        if (/^https?:/.test(e.blockedURI) && new URL(e.blockedURI).origin !== location.origin)
            window.reportExternal(e.blockedURI);
    });
}
"""

# A vertically scrollable page or card list is fine. A clipped title, inaccessible
# control or board spilling off either side is not. Ignore intentionally hidden captions.
LAYOUT = """({selector, board, dir}) => {
    const w = document.documentElement.clientWidth, bad = [];
    if (document.documentElement.scrollWidth > w + 1) bad.push('page scrolls horizontally');
    const box = el => el.getBoundingClientRect();
    const dlg = document.querySelector('dialog[open]');
    if (dlg) {
        const r = box(dlg);
        if (r.left < -1 || r.top < -1 || r.right > w+1 || r.bottom > innerHeight+1)
            bad.push('dialog outside screen');
        if (getComputedStyle(dlg).direction !== dir) bad.push('dialog direction');
    }
    const fields = Array.from(document.querySelectorAll(selector)).filter(el =>
        box(el).width > 2 && box(el).height > 2 && getComputedStyle(el).visibility !== 'hidden');
    if (!fields.length) bad.push('no visible content for '+selector);
    for (const el of fields) {
        const r = box(el), style = getComputedStyle(el);
        const name = (el.className + ' ' + el.textContent.trim()).slice(0,65);
        if (r.left < -2 || r.right > w+2) bad.push('horizontal overflow '+name);
        if (el.matches('button') && (r.width < 39 || r.height < 39)) bad.push('small target '+name);
        if (el.matches('h2,strong,small') && (!el.textContent.trim() || parseFloat(style.fontSize) < 12))
            bad.push('unreadable '+name);
        if (el.matches('strong,h2,small')) {
            const parent = el.closest('button') || el;
            const area = box(parent), range = document.createRange();
            const clipY = parent !== el || style.overflowY !== 'visible';
            range.selectNodeContents(el);
            for (const line of range.getClientRects()) {
                if (line.left < area.left-2 || line.right > area.right+2 ||
                    (clipY && (line.top < area.top-3 || line.bottom > area.bottom+3))) {
                    bad.push('label clipped '+name); break;
                }
            }
        }
    }
    if (board) {
        const cells = [...document.querySelectorAll('#board-host .square[data-square]')];
        if (cells.length !== 64 || new Set(cells.map(c => c.dataset.square)).size !== 64)
            bad.push('expected 64 distinct squares');
        if (cells.some(c => {const r = box(c);
            return r.width < 24 || r.height < 24 || r.left < -2 || r.right > w+2;}))
            bad.push('board outside screen or too small');
    }
    return bad;
}"""


def require(value, message):
    if not value:
        raise AssertionError(message)


async def walk(browser, base, out, locale, size):
    lang = locale[:2]
    width, height = size
    tag = f'{lang}-{width}x{height}'
    direction = 'rtl' if lang == 'he' else 'ltr'
    errors = []
    page = None
    context = await browser.new_context(viewport={'width': width, 'height': height}, is_mobile=True,
                                        has_touch=True, locale=locale, timezone_id='Asia/Jerusalem',
                                        service_workers='block', reduced_motion='reduce' if width == 320 else 'no-preference')

    async def local_only(route):
        url = route.request.url
        if url.startswith((base+'/', 'blob:'+base+'/', 'data:')):
            await route.continue_()
        else:
            errors.append('outbound request '+url)
            await route.abort()

    async def block_socket(socket):
        errors.append('WebSocket '+socket.url)
        await socket.close()

    async def shot(name, selector, board=False):
        await page.evaluate('() => document.fonts.ready.then(() => true)')
        await page.screenshot(path=out / f'{tag}-{name}.png', animations='disabled')
        issues = await page.evaluate(LAYOUT, dict(selector=selector, board=board, dir=direction))
        errors.extend(name+': '+issue for issue in issues)

    async def board_and_tools(surface, toolbar):
        # Check before tapping. Playwright will scroll an off-screen button
        # into view for us, potentially concealing the first ranks of the board.
        await page.evaluate('() => document.fonts.ready.then(() => true)')
        grid = await page.locator(surface).bounding_box()
        actions = await page.locator(toolbar).bounding_box()
        topbar = await page.locator('.topbar').bounding_box()
        top = max(0, topbar['y'] + topbar['height'])
        end = actions['y'] + actions['height']
        print(tag, surface, 'board top', round(grid['y']), 'controls bottom', round(end), flush=True)
        require(grid['y'] >= top - 1 and grid['y'] + grid['height'] <= actions['y'] + 1 and end <= height - 8,
                f'{surface} and {toolbar} must be visible together: {grid}, {actions}, {topbar}')

    async def cards(root, attr):
        buttons = page.locator(f'{root} button[{attr}]')
        names = await buttons.evaluate_all('(buttons, attr) => buttons.map(b => b.getAttribute(attr)).sort()', attr)
        require(names == GAMES, f'{root} choices {names}')
        for button in await buttons.all():
            await button.scroll_into_view_if_needed()
            # A trial tap checks the actual hit target even in a scrollable dialog.
            await button.tap(trial=True)
            require(await button.locator('strong').is_visible(), f'missing title in {root}')
            require(await button.locator('.start-icon svg').first.is_visible(), f'missing art in {root}')

    def cell(sq):
        require(re.fullmatch('[a-h][1-8]', sq), f'invalid square {sq!r}')
        return page.locator(f'#board-host .square[data-square="{sq}"]')

    try:
        await context.route('**/*', local_only)
        await context.route_web_socket('**/*', block_socket)
        await context.expose_function('reportExternal', lambda url: errors.append('CSP '+url))
        await context.add_init_script(BOOT)
        page = await context.new_page()
        page.on('pageerror', lambda e: errors.append('script '+str(e)))
        page.on('crash', lambda _: errors.append('page crashed'))
        page.set_default_timeout(9000)
        await page.clock.set_fixed_time(DATE)
        index = base+'/index.html'
        await page.goto(index)
        await page.locator('.first-run [data-first=minis]').wait_for()
        meta = await page.evaluate('''() => [document.documentElement.lang, getComputedStyle(document.body).direction,
                                              document.documentElement.dataset.app, String(window.__simba.version)]''')
        require(meta == [lang, direction, 'android', expected_code()], f'wrong edition {meta}')
        header = await page.locator('.topbar').bounding_box()
        require(0 < header['height'] < 70, f'header too tall {header}')
        require(await page.locator('.langs > [lang] > span:visible').count() == 4, 'duplicate language names')
        hero = page.locator('.champ188')
        await hero.wait_for()
        require(await hero.evaluate('async img => {await img.decode();return img.naturalWidth > 0}'),
                'missing local hero illustration')
        await shot('01-welcome', '.first-run :is(h2,.start,strong,small)')
        await page.locator('[data-first=all]').tap()
        await page.locator('.start-buttons:not([hidden])').wait_for()
        await page.locator('.rw188-btn.rw188-home').wait_for()
        await page.evaluate("scrollTo({top:0,behavior:'instant'})")
        await shot('02-home', '.start-buttons :is(button,strong,small),.rw188-home')
        await page.locator('.rw188-home').tap()
        gallery = page.locator('dialog.rw188-gallery[open]')
        await gallery.wait_for()
        require(await gallery.locator('.rw188-pin').count() == 6, 'expected six collectible badges')
        require(await gallery.locator('header bdi').inner_text() == '0/18', 'not a fresh profile')
        await shot('03-rewards', '.rw188-gallery :is(h2,button)')
        for tier in (1, 2, 0):
            await gallery.locator(f'[data-tier="{tier}"]').tap()
            require(await gallery.locator('.rw188-pin').first.get_attribute('data-badge') == str(6*tier), 'wrong tier')
        await gallery.locator('.rw188-go').tap()
        await page.wait_for_function("""() => location.hash === '#daily' && window.__simba.board.interactive &&
            window.__simba.controller.chess?.history().length === 1 && !document.documentElement.dataset.vt""")
        await page.locator('.rw188-day').wait_for()
        await shot('04-daily', '#panel-head .question,.puzzle-actions button', True)

        # Real move input; never award by changing storage or calling controller methods.
        line = await page.evaluate('window.__simba.controller.line')
        require(len(line) >= 2, 'missing daily puzzle')
        for i in range(1, len(line), 2):
            await page.wait_for_function("""step => {const c = window.__simba.controller;
                return !c.busy && c.step === step && window.__simba.board.interactive}""", arg=i)
            move = line[i]
            await cell(move[:2]).tap()
            await page.locator(f'#board-host [data-square="{move[:2]}"][data-selected]').wait_for()
            await cell(move[2:4]).tap()
            if len(move) == 5:
                await page.locator(f'.promo-choice[data-piece$="{move[4]}"]').tap()
        await page.locator('.rw188-day[data-earned=true]').wait_for()
        require(await page.locator('.rw188-day bdi').inner_text() == '1/18', 'unexpected award')
        await page.locator('.rw188-day').tap()
        await gallery.wait_for()
        require(await gallery.locator('.rw188-pin[data-state=owned]').count() == 1, 'wrong unlocked count')
        await shot('04b-earned', '.rw188-gallery :is(h2,button)')
        await gallery.locator('.rw188-close').tap()
        await page.locator('[data-mode-tab=arcade]').tap()
        await page.locator('.mini-dialog[open] [data-mini=echo]').wait_for()
        await shot('05-menu', '.mini-dialog :is(h2,button,strong,small)')
        await cards('.mini-dialog', 'data-mini')
        await page.locator('.mini-dialog [data-mini=echo]').tap()
        await page.locator('#simba-app[data-arcade=echo][data-echo=watch]').wait_for()
        await page.locator('#simba-app[data-arcade=echo][data-echo=play]').wait_for(timeout=16000)
        require(page.url.endswith('#arcade-echo'), 'missing Echo route')
        await shot('06-echo', '.echo-title h2,.echo-actions button,.echo-note', True)
        controls = await page.locator('.echo-actions').bounding_box()
        print(tag, 'header', round(header['height']), 'echo actions bottom', round(controls['y'] + controls['height']), flush=True)
        require(controls['y'] >= 0 and controls['y'] + controls['height'] <= height - 14,
                f'replay buttons need a bottom margin on {tag}: {controls}')
        grid = await page.locator('#board-host .board').bounding_box()
        require(grid['y'] >= -1 and grid['y'] + grid['height'] <= controls['y'] + 1,
                f'board not fully above replay buttons on {tag}: {grid}')
        path = await page.evaluate('window.__simba.controller.route.path.slice(1)')
        require(len(path) == 2, f'unexpected Echo introduction {path}')
        require(await page.locator('.echo-token svg').first.is_visible(), 'missing Echo piece')
        for sq in path:
            await cell(sq).tap()
        await page.locator('#simba-app[data-echo=won] .echo-next').wait_for()
        require(await page.evaluate("JSON.parse(localStorage.getItem('simba-arcade')).echo.best") == 1, 'missing Echo progress')
        await shot('07-solved', '.echo-title h2,.echo-actions button,.echo-note', True)

        await page.goto(index+'#arcade-stars')
        await page.locator('.sk-sky .sk-knight').wait_for()
        require(await page.evaluate("JSON.parse(localStorage.getItem('simba-arcade')).echo.best") == 1, 'Echo progress lost on reload')
        await board_and_tools('#board-host .board', '.sk-actions')
        await page.locator('.sk-hint').tap()
        await board_and_tools('#board-host .board', '.sk-actions')
        await page.locator('#board-host .square[data-sk-hint]').wait_for()
        require(await page.locator('.sk-star svg').first.is_visible(), 'missing star art')
        await shot('08-stars', '.sk-heading h2,.sk-actions button,.sk-links button', True)
        await page.locator('.sk-all').tap()
        await page.locator('#panel [data-arc=echo]').wait_for()
        require(page.url.endswith('#arcade'), 'missing arcade route')
        await shot('09-arcade', '#panel .arc-hub :is(button,strong,small)')
        await cards('#panel', 'data-arc')
        await page.locator('#panel [data-arc=city]').tap()
        await page.locator('.city-svg').first.wait_for()
        await page.wait_for_function("() => !document.documentElement.dataset.vt && !!window.__simba?.controller?.level")
        await shot('10-city', '#panel-head h2,.city-svg')
        await board_and_tools('.city-stage', '.city-kit')
        await page.locator('.city-kit .city-tool').first.tap(trial=True)
    except Exception as exc:
        errors.append(str(exc))
        if page and not page.is_closed():
            try:
                await page.screenshot(path=out / f'{tag}-failure.png', timeout=2500)
            except Exception as capture:
                errors.append('screenshot failed: '+str(capture))
    finally:
        await context.close()
    print(('FAIL' if errors else 'PASS'), tag, *errors[:12], flush=True)
    return not errors


async def run(args):
    if sys.platform != 'linux':
        print('SKIP 77: Linux Chromium only. No browser started.', file=sys.stderr)
        return 77
    if not (WWW / 'index.html').is_file() or (WWW / 'smoke.js').exists():
        raise SystemExit('Build a clean mobile/www with npm run build:mobile first.')
    from browser import NAME, launch
    if NAME != 'chromium':
        print('SKIP 77: Chromium only. No browser started.', file=sys.stderr)
        return 77
    from playwright.async_api import async_playwright
    if args.output:
        args.output.mkdir(parents=True, exist_ok=True)
    out = Path(tempfile.mkdtemp(prefix='simba-mobile-', dir=args.output)).resolve()
    print('Screenshots', out, flush=True)
    pairs = list(product(LOCALES, SIZES) if args.all else zip(LOCALES, SIZES))
    with local_server() as base:
        async with async_playwright() as playwright:
            browser = await launch(playwright)
            try:
                results = [await walk(browser, base, out, lang, size) for lang, size in pairs]
            finally:
                await browser.close()
    print(f'{sum(results)}/{len(pairs)} device and language pairs passed')
    return 0 if all(results) else 1


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path)
    parser.add_argument('--all', action='store_true')
    sys.exit(asyncio.run(run(parser.parse_args())))
