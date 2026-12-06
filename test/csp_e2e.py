# The game under the site's own content policy. The site answers every page with a strict Content-Security-Policy
# (see docs/security.md); this check serves the built game with the same policy and looks at what still works and
# what the policy stops, so that a function never breaks without anybody noticing.
#   pass 1: the site's policy as it is  -> the game, its worker, the parts, the signatures and Stockfish work (a worker
#                                           answers to its own file's headers, not the page's); the Lichess import
#                                           is stopped, and the game says so
#   pass 2: with lichess.org allowed     -> the Lichess request goes out
#   pass 3: Stockfish cannot load        -> the game says so and plays on with Simba's own strongest level
import asyncio, sys, json, base64, os
from playwright.async_api import async_playwright
from browser import launch, NAME
BASE = 'http://localhost:4173'
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info)
NONCE = 'dGVzdG5vbmNlMTIzNDU2Nzg'
def policy(extra_script='', extra_connect=''):
    return '; '.join(["default-src 'self'", "base-uri 'self'", "object-src 'none'", "frame-ancestors 'self'",
        f"script-src 'self' 'nonce-{NONCE}'" + extra_script, "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' data: https://fonts.gstatic.com", "img-src 'self' data: blob:",
        "frame-src 'self' https://maps.google.com https://www.google.com https://www.youtube-nocookie.com https://secured.israelgives.org",
        "connect-src 'self'" + extra_connect, "form-action 'self'"])
WATCH = "window.__csp = []; document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.violatedDirective + ' ' + (e.blockedURI || 'inline').slice(0, 60)));"
async def page_with(b, csp):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 900})
    await ctx.add_init_script(WATCH)
    async def doc(route):
        r = await route.fetch()
        await route.fulfill(response=r, headers={**r.headers, 'content-security-policy': csp})
    await ctx.route(lambda url: url.startswith(BASE) and ('play-with-simba' in url.split('/')[3].split('#')[0].split('?')[0]) and '/play-with-simba/' not in url, doc)
    # lichess.org is never really called from a check: when the policy lets the request out, it gets a canned answer
    async def lichess(route): await route.fulfill(status=200, content_type='application/x-ndjson', body='')
    await ctx.route('https://lichess.org/**', lichess)
    pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    return ctx, pg, errs
async def gm_game(pg):
    await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.wait_for_selector('input[name=level][value=gm]', state='attached', timeout=10000)
    await pg.click('label.choice:has(input[name=level][value=gm])'); await pg.click('text=Начать партию'); await pg.wait_for_timeout(1200)
    await pg.click('#board-host .square[data-square="e2"]'); await pg.click('#board-host .square[data-square="e4"]')
    await pg.wait_for_function("() => window.__simba.controller.chess.history().length >= 2", timeout=40000)
async def main():
    async with async_playwright() as p:
        b = await launch(p)
        # ---------- pass 1: the site's policy as it is ----------
        ctx, pg, errs = await page_with(b, policy())
        await pg.goto(BASE + '/ru-play-with-simba'); await pg.wait_for_timeout(1500)
        check('The policy really is applied to the page', await pg.evaluate("(async () => { try { await fetch('https://example.org/'); return false; } catch { return true; } })()"))
        check('The page starts under the site policy', await pg.evaluate("document.querySelector('#simba-app').classList.contains('ready')") and await pg.is_visible('.start-buttons'))
        await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.wait_for_selector('label.choice:has(input[value=novice])', timeout=10000)
        await pg.click('label.choice:has(input[value=novice])'); await pg.click('text=Начать партию'); await pg.wait_for_timeout(1200)
        await pg.click('#board-host .square[data-square="e2"]'); await pg.click('#board-host .square[data-square="e4"]')
        await pg.wait_for_function("() => window.__simba.controller.chess.history().length >= 2", timeout=30000)
        check('Simba\'s own engine (a worker) answers under the policy', True)
        await pg.goto('about:blank'); await pg.goto(BASE + '/ru-play-with-simba#daily'); await pg.wait_for_selector('.question', timeout=15000)
        check('The daily puzzle (a part and a data part) loads', len(await pg.inner_text('.question')) > 3)
        await pg.goto('about:blank'); await pg.goto(BASE + '/ru-play-with-simba#learn-start'); await pg.wait_for_selector('.question', timeout=15000)
        check('The course loads', 'центр' in (await pg.inner_text('.question')).lower())
        signed = await pg.evaluate("(async () => { try { const k = await crypto.subtle.generateKey({name: 'ECDSA', namedCurve: 'P-256'}, true, ['sign', 'verify']); return !!k; } catch { return false; } })()")
        check('Signatures can be made and checked under the policy', signed)
        before = await pg.evaluate("window.__csp.slice()")
        await gm_game(pg)
        down = await pg.evaluate("[window.__simba.controller.gmDown === true, !!document.querySelector('.gm-down'), window.__simba.bot.sfDown === true]")
        check('Stockfish plays under the site policy as it is', down == [False, False, False], down)
        await pg.goto('about:blank'); await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.wait_for_selector('input[aria-label="Ник на Lichess"]', state='attached', timeout=10000)
        await pg.evaluate("document.querySelector('input[aria-label=\"Ник на Lichess\"]').closest('details')?.setAttribute('open', '')")
        await pg.fill('input[aria-label="Ник на Lichess"]', 'somebody'); await pg.click('button:has-text("Загрузить партии")'); await pg.wait_for_timeout(1500)
        check('The Lichess import is stopped by the policy, and the game says so', 'Lichess не ответил' in await pg.inner_text('.own-games, .own-box, #panel'))
        seen = await pg.evaluate("window.__csp")
        kinds = sorted(set(v.split(' ')[0] for v in seen + before))
        print('   stopped under the site policy:', sorted(set(seen + before)))
        check('Nothing else is stopped: only the page\'s inline script and lichess.org', set(kinds) <= {'script-src', 'script-src-elem', 'connect-src'} and not any('127.0.0.1' in v or 'localhost' in v for v in seen + before), kinds)
        check('No script errors under the policy', not errs, errs[:3])
        await ctx.close()
        # ---------- pass 2: with the two additions ----------
        ctx, pg, errs = await page_with(b, policy('', ' https://lichess.org'))
        await pg.goto('about:blank'); await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.wait_for_selector('input[aria-label="Ник на Lichess"]', state='attached', timeout=10000)
        await pg.evaluate("document.querySelector('input[aria-label=\"Ник на Lichess\"]').closest('details')?.setAttribute('open', '')")
        await pg.fill('input[aria-label="Ник на Lichess"]', 'somebody'); await pg.click('button:has-text("Загрузить партии")'); await pg.wait_for_timeout(1500)
        seen = await pg.evaluate("window.__csp")
        check('With lichess.org in connect-src the request goes out', not any(v.startswith('connect-src') for v in seen) and 'Lichess не ответил' not in await pg.inner_text('#panel'), seen)
        check('No script errors with the addition', not errs, errs[:3])
        await ctx.close()
        # ---------- pass 3: Stockfish cannot load (its file is refused) ----------
        ctx, pg, errs = await page_with(b, policy())
        async def refuse(route): await route.abort()
        await ctx.route('**/stockfish/*.wasm*', refuse); await ctx.route('**/stockfish/stockfish-*.js*', refuse)
        await gm_game(pg)
        # (the first replies come from the opening book; a position outside it makes the game reach for Stockfish)
        await pg.evaluate("window.__simba.bot.ask('r3k2r/1pp2ppp/p1n1bn2/3qp3/1b1P4/2NBPN2/PP1B1PPP/R2QK2R w KQkq - 0 10', 'gmmax', []).catch(() => null)")
        await pg.wait_for_selector('.gm-down', timeout=30000)
        down = await pg.evaluate("[window.__simba.controller.gmDown === true, window.__simba.bot.sfDown === true]")
        check('When Stockfish cannot load, the game says so and plays on', down == [True, True] and 'сейчас недоступен' in (await pg.inner_text('.gm-down')).lower(), down)
        await ctx.close(); await b.close()
    print(f'{sum(res)}/{len(res)} passed')
    return all(res)
sys.exit(0 if asyncio.run(main()) else 1)
