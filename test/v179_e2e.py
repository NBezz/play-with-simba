# Browser checks of version 179: the mini games (hub, «Координаты», «Зоркий глаз», «Мат или не мат?»), their cards on
# the home screen and their tab, the city's seventh chapter, the same short tab names on a phone and a laptop.
import asyncio, sys
from playwright.async_api import async_playwright
from browser import launch
BASE = 'http://localhost:4173'
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info, flush=True)
C = "window.__simba.controller"
async def tap(pg, sq): await pg.click(f'#board-host .square[data-square="{sq}"]', force=True)
async def main():
    async with async_playwright() as p:
        b = await launch(p)
        for tag, vw, vh, lang in (('phone', 402, 874, 'ru'), ('desk', 1440, 900, 'he')):
            pg = await b.new_page(viewport={'width': vw, 'height': vh}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(f'{BASE}/{lang}-play-with-simba'); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(800)
            check(f'{tag}: one button for the mini games on the home screen (v182)', await pg.locator('[data-minis]').count() == 1 and await pg.locator('.mini-games').count() == 0)
            await pg.click('[data-minis]'); await pg.wait_for_selector('.mini-dialog [data-mini=coord]'); await pg.click('.mini-dialog [data-mini=coord]'); await pg.wait_for_selector('.arc-go', timeout=10000)
            check(f'{tag}: a card opens its game', await pg.evaluate("location.hash") == '#arcade-coord' and await pg.evaluate("document.querySelector('[data-mode-tab=arcade]').getAttribute('aria-current')") == 'page')
            short = await pg.evaluate("[...document.querySelectorAll('.mode-tabs [data-mode-tab]')].map(b => [getComputedStyle(b.querySelector('.short')).display, getComputedStyle(b.querySelector('.full')).display])")
            check(f'{tag}: five tabs with the short names', len(short) == 5 and all(s != 'none' and f == 'none' for s, f in short), short)
            fits = await pg.evaluate("(() => { const n = document.querySelector('.mode-tabs'); return n.scrollWidth <= n.clientWidth + 1 && [...n.querySelectorAll('.tool')].every(x => x.getBoundingClientRect().right <= innerWidth); })()")
            check(f'{tag}: the tab bar and its tools fit the screen', fits)
            # ---- coordinates
            check(f'{tag}: coordinates on the board are hidden', await pg.evaluate("getComputedStyle(document.querySelector('#board-host .coord')).visibility") == 'hidden')
            await pg.click('.arc-go'); await pg.wait_for_function(f"{C}.running && {C}.want", timeout=8000)
            want = await pg.evaluate(f"{C}.want"); asked = await pg.inner_text('.arc-sq')
            check(f'{tag}: the asked square is shown', asked == want, [asked, want])
            await tap(pg, want); await pg.wait_for_timeout(200)
            s1 = await pg.evaluate(f"[{C}.score, {C}.right, {C}.combo]")
            want2 = await pg.evaluate(f"{C}.want"); await tap(pg, want2); await pg.wait_for_timeout(200)
            s2 = await pg.evaluate(f"[{C}.score, {C}.right, {C}.combo]")
            check(f'{tag}: right taps score, a streak scores more', s1 == [10, 1, 1] and s2 == [30, 2, 2], [s1, s2])
            want3 = await pg.evaluate(f"{C}.want"); wrong = 'a1' if want3 != 'a1' else 'h8'; left = await pg.evaluate(f"{C}.left")
            await tap(pg, wrong); await pg.wait_for_timeout(150)
            s3 = await pg.evaluate(f"[{C}.score, {C}.combo, {C}.left]")
            check(f'{tag}: a wrong tap costs two seconds and the streak', s3[0] == 30 and s3[1] == 0 and left - s3[2] >= 2000, s3)
            await pg.evaluate(f"{C}.left = 50"); await pg.wait_for_selector('.arc-result', timeout=5000)
            best = await pg.evaluate("JSON.parse(localStorage.getItem('simba-arcade')).coord")
            check(f'{tag}: the run ends with a record kept', best['best'] == 30 and best['n'] == 2 and await pg.locator('.arc-result.record').count() == 1, best)
            check(f'{tag}: respect earned', await pg.evaluate("+localStorage.getItem('simba-respect')") >= 4)
            # ---- sharp eye
            await pg.goto('about:blank'); await pg.goto(f'{BASE}/{lang}-play-with-simba#arcade-eye'); await pg.wait_for_selector('.arc-go', timeout=10000); await pg.click('.arc-go')
            await pg.wait_for_function(f"{C}.running && {C}.targets && {C}.targets.size", timeout=15000)
            info = await pg.evaluate(f"(() => {{ const c = {C}, ch = c.chess, t = [...c.targets]; const ok = t.every(sq => {{ const p = ch.get(sq), foe = p.color === 'w' ? 'b' : 'w'; return p.type !== 'k' && ch.attackers(sq, foe).length && !ch.attackers(sq, p.color).length; }}); return [t, ok]; }})()")
            check(f'{tag}: one to three pieces that hang, each attacked and undefended', 1 <= len(info[0]) <= 3 and info[1], info)
            for sq in info[0]: await tap(pg, sq); await pg.wait_for_timeout(120)
            await pg.wait_for_function(f"{C}.right === 1", timeout=4000)
            await pg.wait_for_function(f"!{C}.locked && {C}.found.size === 0", timeout=4000)
            safe = await pg.evaluate(f"(() => {{ const c = {C}; for (const row of c.chess.board()) for (const p of row) if (p && p.type === 'k') return p.square; }})()")
            await tap(pg, safe); await pg.wait_for_timeout(150)
            check(f'{tag}: a king is never the answer', await pg.evaluate(f"{C}.combo") == 0)
            # ---- mate or not
            await pg.goto('about:blank'); await pg.goto(f'{BASE}/{lang}-play-with-simba#arcade-mate'); await pg.wait_for_selector('.arc-go', timeout=10000); await pg.click('.arc-go')
            await pg.wait_for_selector('.arc-yes', timeout=15000)
            ok = True
            for _ in range(6):
                st = await pg.evaluate(f"[{C}.isMate, {C}.chess.isCheckmate(), {C}.chess.inCheck(), {C}.right]")
                ok = ok and st[0] == st[1] and st[2]
                await pg.click('.arc-yes' if st[0] else '.arc-no'); await pg.wait_for_function(f"{C}.right === {st[3] + 1}", timeout=4000); await pg.wait_for_function(f"!{C}.locked", timeout=4000); await pg.wait_for_timeout(700)
            check(f'{tag}: every position is a check, and "mate" is true exactly when it is mate', ok)
            st = await pg.evaluate(f"[{C}.isMate, {C}.right]")
            await pg.click('.arc-no' if st[0] else '.arc-yes'); await pg.wait_for_timeout(300)
            note = await pg.inner_text('.arc-note')
            check(f'{tag}: a wrong answer is explained', len(note) > 5 and await pg.evaluate(f"{C}.right") == st[1], note)
            await pg.screenshot(path=f'shots/v179-{tag}-mate.png')
            # ---- hub and the city's new chapter
            await pg.goto('about:blank'); await pg.goto(f'{BASE}/{lang}-play-with-simba#arcade'); await pg.wait_for_selector('.arc-hub', timeout=10000)
            check(f'{tag}: the hub lists five games with the record', await pg.locator('.arc-hub .arc-card').count() == 5 and '30' in await pg.inner_text('.arc-card.g-coord'))
            await pg.click('.arc-card.g-city'); await pg.wait_for_selector('.city-menu', timeout=15000)
            check(f'{tag}: the city has a seventh chapter of four levels', await pg.locator('.city-ch').count() == 7 and await pg.locator('.city-lv').count() == 28)
            check(f'{tag}: no errors on the page', not errs, errs[:3])
            await pg.close()
        await b.close()
    print(f'SUMMARY {sum(res)} / {len(res)}'); sys.exit(0 if all(res) else 1)
asyncio.run(main())
