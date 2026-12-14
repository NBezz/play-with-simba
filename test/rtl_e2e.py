# Hebrew on a phone: every screen at 390 px wide, right to left. Nothing may stick out past the sides of the screen
# and the page may not scroll sideways. (The same walk is made in Russian, to tell a right-to-left fault from a general one.)
import asyncio, sys, json, os
from playwright.async_api import async_playwright
from browser import launch
BASE = 'http://localhost:4173'
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info)
SCREENS = [('home', ''), ('play setup', '#play'), ('daily', '#daily'), ('homework', '#hw'), ('course', '#learn'), ('course: start', '#learn-start'), ('repertoire', '#rep-italian'),
           ('coach', '#coach'), ('archive', '#games'), ('position', '#position-1'), ('mate trainer', '#mate-q')]
# what sticks out sideways: visible elements of the game whose box leaves the screen by more than 2 px
OUT = """(() => { const W = document.documentElement.clientWidth, bad = [];
  for (const el of document.querySelectorAll('#simba-app *, dialog[open] *, .update-bar *')) {
    if (el.closest('.scenery, .game-scene, .hero-side, .board, .story-track, .theme-grid, [hidden], .sr-only, .cat-pop, .cat-peek, .result-overlay, svg')) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || cs.position === 'fixed') continue;
    // inside a box that scrolls sideways by design
    let p = el.parentElement, scroller = false; while (p && p !== document.body) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') { scroller = true; break; } p = p.parentElement; }
    if (scroller) continue;
    if (r.right > W + 2 || r.left < -2) bad.push((el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : el.tagName.toLowerCase()) + ' ' + Math.round(r.left) + '..' + Math.round(r.right));
  }
  return {sideways: document.documentElement.scrollWidth - W, bad: [...new Set(bad)].slice(0, 6)}; })()"""
async def walk(b, lang):
    pg = await b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pre = '' if lang == 'en' else lang + '-'
    for name, hash_ in SCREENS:
        await pg.goto('about:blank'); await pg.goto(f'{BASE}/{pre}play-with-simba{hash_}'); await pg.wait_for_timeout(1700)
        await pg.evaluate("() => document.fonts.ready.then(() => true)")
        o = await pg.evaluate(OUT)
        check(f'{lang}: {name} fits the screen', o['sideways'] <= 1 and not o['bad'], o)
        if lang == 'he': await pg.screenshot(path=f"shots/rtl-{name.replace(' ', '-').replace(':', '')}.png")
    # a game in progress, and the style menu and a dialog open
    await pg.goto('about:blank'); await pg.goto(f'{BASE}/{pre}play-with-simba#play'); await pg.wait_for_selector('label.choice:has(input[value=novice])')
    await pg.click('label.choice:has(input[value=novice])'); await pg.click('form button[type=submit], form .ctl.strong'); await pg.wait_for_timeout(1500)
    await pg.wait_for_function("() => window.__simba?.board.interactive && !document.documentElement.dataset.vt")
    await pg.tap('#board-host .square[data-square="e2"]')
    await pg.wait_for_selector('#board-host .square[data-square="e2"][data-selected]')
    await pg.tap('#board-host .square[data-square="e4"]')
    await pg.wait_for_function("() => window.__simba.controller.chess.history()[0] === 'e4'")
    await pg.wait_for_timeout(2500)
    o = await pg.evaluate(OUT); check(f'{lang}: a game in progress fits the screen', o['sideways'] <= 1 and not o['bad'], o)
    if lang == 'he': await pg.screenshot(path='shots/rtl-game.png')
    await pg.click('#style-toggle'); await pg.wait_for_selector('.comfort'); await pg.wait_for_timeout(300)
    pop = await pg.evaluate("(() => { const r = document.querySelector('.tool-pop').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), document.documentElement.clientWidth]; })()")
    check(f'{lang}: the look menu stays on the screen', pop[0] >= -1 and pop[1] <= pop[2] + 1, pop)
    if lang == 'he': await pg.screenshot(path='shots/rtl-menu.png')
    await pg.click('#report-problem'); await pg.wait_for_selector('.problem-dialog'); await pg.wait_for_timeout(300)
    dl = await pg.evaluate("(() => { const r = document.querySelector('.problem-dialog').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), document.documentElement.clientWidth, getComputedStyle(document.querySelector('.problem-dialog')).direction]; })()")
    check(f'{lang}: a dialog stays on the screen and reads the right way', dl[0] >= -1 and dl[1] <= dl[2] + 1 and dl[3] == ('rtl' if lang == 'he' else 'ltr'), dl)
    check(f'{lang}: no page errors', not errs, errs[:3])
    await pg.close()
async def main():
    async with async_playwright() as p:
        b = await launch(p)
        for lang in ['he', 'ru']: await walk(b, lang)
        await b.close()
    print(f'{sum(res)}/{len(res)} passed')
    return all(res)
sys.exit(0 if asyncio.run(main()) else 1)
