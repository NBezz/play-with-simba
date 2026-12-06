# Version 162, from an iPhone screen recording: on a phone the mate does not push the board out of its frame, the
# victory card fits the board, awards come one at a time, Simba's line sits on his bar, the toolbar is shorter, the
# install button is not offered inside another app's viewer, and the threat marks step back while a piece is picked.
import asyncio, sys
from playwright.async_api import async_playwright
from browser import launch, NAME
BASE = 'http://localhost:4173'
SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.1 Mobile/15E148 Safari/604.1'
INAPP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info)
async def phone(b, ua):
    kw = {'viewport': {'width': 402, 'height': 874}, 'has_touch': True}
    if NAME == 'chromium': kw['user_agent'] = ua
    pg = await b.new_page(**kw); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.evaluate("localStorage.setItem('simba-view', '3d'); localStorage.setItem('simba-welcome', '1')"); await pg.reload()
    await pg.wait_for_selector('label.choice:has(input[value=novice])'); await pg.click('label.choice:has(input[value=novice])'); await pg.click('text=Начать партию'); await pg.wait_for_timeout(1500)
    return pg, errs
BOX = "(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); })"
async def main():
    async with async_playwright() as p:
        b = await launch(p)
        pg, errs = await phone(b, SAFARI)
        tools = await pg.evaluate("[...document.querySelectorAll('.board-tools .tool')].filter(e => getComputedStyle(e).display !== 'none' && !e.hidden).map(e => e.id)")
        check('Phone toolbar keeps the main buttons only', 'theme-toggle' not in tools and 'talk-toggle' not in tools and 'sound-toggle' in tools and 'view-toggle' in tools, tools)
        await pg.click('#style-toggle'); await pg.wait_for_selector('.comfort')
        before = await pg.evaluate("document.querySelector('#talk-toggle').getAttribute('aria-pressed')")
        await pg.click('[data-proxy=talk-toggle]'); after = await pg.evaluate("document.querySelector('#talk-toggle').getAttribute('aria-pressed')")
        check('Simba\'s remarks and day/night are in the look menu instead', await pg.locator('[data-proxy=theme-toggle]').is_visible() and before != after, [before, after])
        await pg.click('[data-proxy=talk-toggle]'); await pg.keyboard.press('Escape'); await pg.mouse.click(5, 300); await pg.wait_for_timeout(300)
        if NAME == 'chromium': check('In Safari the install button is offered', await pg.evaluate("!document.querySelector('#install-toggle').hidden"))
        # threat marks step back while a piece is picked
        await pg.evaluate("""(() => { const c = window.__simba.controller, b = window.__simba.board;
          c.chess.load('r1b1k2r/ppp2ppp/2n5/1B1pq3/4n3/8/PPP2PPP/RNBQK2R w KQkq - 0 1'); b.set({chess: c.chess, interactive: true}); b.setAlerts(new Map([['b5','danger'],['c2','danger']])); })()""")
        await pg.wait_for_timeout(200)
        o1 = await pg.evaluate("getComputedStyle(document.querySelector('#board-host .square[data-square=b5] .sq-alert')).opacity")
        await pg.click('#board-host .square[data-square="d1"]'); await pg.wait_for_timeout(400)
        o2 = await pg.evaluate("getComputedStyle(document.querySelector('#board-host .square[data-square=b5] .sq-alert')).opacity")
        check('Threat marks fade while a piece is picked', float(o1) == 1 and float(o2) < .5, [o1, o2])
        # a quick mate: the board stays in its frame, the card fits, awards come one by one
        await pg.click('#board-host .square[data-square="d1"]')
        await pg.evaluate("""(() => { const c = window.__simba.controller, b = window.__simba.board; c.chess.load('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 30'); b.set({chess: c.chess, interactive: true}); b.setAlerts(null); })()""")
        await pg.wait_for_timeout(200)
        await pg.click('#board-host .square[data-square="a1"]'); await pg.click('#board-host .square[data-square="a8"]')
        await pg.wait_for_function("() => document.querySelector('#board-host').classList.contains('mate-zoom')", timeout=8000)
        await pg.wait_for_timeout(1000); during = await pg.evaluate(BOX + "('#board-host')")
        await pg.wait_for_function("() => !document.querySelector('#board-host').classList.contains('mate-zoom')", timeout=8000)
        await pg.wait_for_timeout(1000); before = await pg.evaluate(BOX + "('#board-host')")
        check('At mate the board does not grow out of its frame', all(abs(a - c) <= 2 for a, c in zip(before, during)), [before, during])
        bub = await pg.evaluate(BOX + "('.hud-bubble')"); hud = await pg.evaluate(BOX + "('.hud')")
        check('Simba\'s line sits on his bar, above the board', bub[3] <= hud[3] + 6, [bub, hud])
        await pg.wait_for_selector('.result-overlay .result-actions', timeout=10000); await pg.wait_for_timeout(1200)
        ov = await pg.evaluate(BOX + "('.result-overlay')"); acts = await pg.evaluate("[...document.querySelectorAll('.result-actions > *')].map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; })")
        check('Every button of the victory card is inside the board', all(ov[1] <= t and bt <= ov[3] for t, bt in acts), [ov, acts])
        shown = await pg.evaluate("document.querySelectorAll('.badge-toast').length")
        check('Awards come one at a time', shown <= 1, shown)
        check('No page errors', not errs, errs[:3]); await pg.close()
        if NAME == 'chromium':
            pg, errs = await phone(b, INAPP)
            check('Inside another app\'s viewer the install button is not offered', await pg.evaluate("document.querySelector('#install-toggle').hidden"))
            await pg.close()
        await b.close()
    print(f'{sum(res)}/{len(res)} passed')
    return all(res)
sys.exit(0 if asyncio.run(main()) else 1)
