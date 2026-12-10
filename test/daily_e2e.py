# Browser check of the puzzle of the day, the streak medal and the rating on the setup screen.
import asyncio, json, datetime
from playwright.async_api import async_playwright
from browser import launch, PDF, NAME
BASE = 'http://localhost:4173'
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info)

SOLVE = '''async (mistake) => {
  const c = window.__simba.controller, wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 60 && c.chess.history().length < 1; i++) await wait(100);
  if (mistake) {
    const want = c.line[c.step];
    const m = c.chess.moves({verbose: true}).find(m => m.from + m.to !== want.slice(0, 4));
    await c.onMove({from: m.from, to: m.to}); await wait(1300);
  }
  while (!c.finished) {
    const u = c.line[c.step];
    await c.onMove({from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4]});
    await wait(1200);
  }
  return {fb: document.querySelector('.feedback').innerText, rec: JSON.parse(localStorage.getItem('simba-daily')), rating: JSON.parse(localStorage.getItem('simba-rating')), badges: JSON.parse(localStorage.getItem('simba-badges') || '[]')};
}'''

async def main():
    async with async_playwright() as p:
        b = await launch(p)
        errs = []
        for vw in [(1440, 900), (390, 844)]:
            pg = await b.new_page(viewport={'width': vw[0], 'height': vw[1]})
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(BASE + '/ru-play-with-simba')
            await pg.evaluate("localStorage.clear(); localStorage.setItem('simba-rating', JSON.stringify({r: 800, n: 5, games: 5, puzzles: 0}))")
            await pg.click('[data-start=daily]')
            await pg.wait_for_function('window.__simba.controller && window.__simba.controller.p', timeout=8000)
            await pg.wait_for_timeout(1200)
            r = await pg.evaluate('window.__simba.controller.p[3]')
            check(f'{vw[0]}: puzzle near the player rating', abs(r - 850) <= 150, r)
            check(f'{vw[0]}: address is #daily', pg.url.endswith('#daily'), pg.url)
            await pg.screenshot(path=f'shots/daily-{vw[0]}.png')
            out = await pg.evaluate(SOLVE, True)
            check(f'{vw[0]}: solved after a mistake', 'Решено' in out['fb'], out['fb'])
            check(f'{vw[0]}: streak counts the day', out['rec']['streak'] == 1 and out['rec']['state'] == 'solved', out['rec'])
            check(f'{vw[0]}: rating fell after a mistake', out['rating']['r'] < 800 and out['rating']['puzzles'] == 1, out['rating'])
            await pg.screenshot(path=f'shots/daily-solved-{vw[0]}.png')
            # reopening the same day shows it as done, with "another puzzle"
            await pg.reload(); await pg.wait_for_timeout(1500)
            txt = await pg.inner_text('#simba-app')
            check(f'{vw[0]}: done for today on reopening', 'решена' in txt.lower() and 'ещё задача' in txt.lower(), txt[:300])
            # a practice puzzle moves the rating but not the streak
            await pg.click('text=Ещё задача'); await pg.wait_for_timeout(1500)
            out2 = await pg.evaluate(SOLVE, False)
            check(f'{vw[0]}: practice puzzle raises the rating, streak unchanged', out2['rating']['r'] > out['rating']['r'] and out2['rec']['streak'] == 1, [out2['rating'], out2['rec']])
            await pg.close()
        # seventh day in a row: the medal
        pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(BASE + '/ru-play-with-simba')
        y = await pg.evaluate("(() => { const d = new Date(new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Jerusalem'}).format(new Date()) + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); })()")
        await pg.evaluate("y => { localStorage.clear(); localStorage.setItem('simba-daily', JSON.stringify({day: y, id: '', state: 'solved', streak: 6, best: 6, lastSolved: y})); }", y)
        await pg.goto(BASE + '/ru-play-with-simba#daily')
        await pg.wait_for_function('window.__simba.controller && window.__simba.controller.p', timeout=8000)
        out = await pg.evaluate(SOLVE, False)
        check('Seventh day: streak 7 and the medal', out['rec']['streak'] == 7 and 'week' in out['badges'], out)
        await pg.wait_for_timeout(600)
        await pg.screenshot(path='shots/daily-medal.png')
        # setup screen: rating, suggested level, adaptive switch
        await pg.evaluate("localStorage.setItem('simba-rating', JSON.stringify({r: 1200, n: 8, games: 8, puzzles: 0}))")
        await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.wait_for_timeout(800)
        txt = await pg.inner_text('.setup')
        check('Setup shows the rating', 'Твой рейтинг ≈ 1200' in txt, txt[:200])
        tag = await pg.evaluate("document.querySelector('.suggest-tag')?.closest('label').querySelector('input').value")
        check('Simba suggests the club level at 1200', tag == 'club', tag)
        check('Adaptive switch on by default', await pg.is_checked('input[name=adaptive]'))
        await pg.screenshot(path='shots/setup-rating.png', full_page=True)
        await pg.close()
        # training by theme: the fork set, one solved puzzle counts
        pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(BASE + '/ru-play-with-simba#daily')
        await pg.wait_for_selector('.theme-btn', timeout=8000)
        await pg.wait_for_function("() => document.querySelectorAll('.theme-train:not(.mate-train):not(.win-train) .theme-btn').length >= 16", timeout=8000)
        n = await pg.locator('.theme-train:not(.mate-train):not(.win-train) .theme-btn').count()
        check('Eighteen theme buttons', n == 18, n)
        await pg.click('.theme-btn:has-text("Вилка")'); await pg.wait_for_timeout(1200)
        kick = await pg.inner_text('#simba-app')
        check('Theme puzzle opens with its name', 'тема: вилка' in kick.lower(), kick[:200])
        out = await pg.evaluate(SOLVE, False)
        prog = await pg.evaluate("JSON.parse(localStorage.getItem('simba-themes') || '{}')")
        check('Theme progress counted', len(prog.get('fork', [])) == 1, prog)
        await pg.screenshot(path='shots/theme-fork.png', full_page=True)
        # opening knowledge: names in the tournament list, idea in the review
        await pg.goto(BASE + '/ru-play-with-simba#games'); await pg.wait_for_selector('.gr-opening', timeout=8000)
        ops = await pg.locator('.gr-opening').count()
        first = await pg.locator('.gr-opening').first.inner_text()
        check('Tournament games show their opening', ops >= 70, [ops, first])
        await pg.screenshot(path='shots/games-openings.png')
        await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.wait_for_timeout(600)
        await pg.click('text=Начать партию'); await pg.wait_for_timeout(500)
        info = await pg.evaluate('''async () => { const c = window.__simba.controller; for (const m of ['e4','c5','Nf3','d6','d4']) { if (c.chess.turn() !== c.colour) break; } return true; }''')
        await pg.close()
        # mate trainer: two rooks, the hint engine plays White; the mate must come within the limit and give stars
        pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(BASE + '/ru-play-with-simba#daily'); await pg.wait_for_selector('.theme-btn', timeout=8000)
        await pg.click('.theme-btn:has-text("Двумя ладьями")'); await pg.wait_for_timeout(800)
        check('Mate trainer opens', pg.url.endswith('#mate-rr'), pg.url)
        mres = await pg.evaluate('''async () => {
          const c = window.__simba.controller, w = ms => new Promise(r => setTimeout(r, ms));
          for (let i = 0; i < 40 && !c.done; i++) {
            while (c.thinking) await w(50);
            const r = await window.__simba.bot.ask(c.chess.fen(), 'hint', c.hist);
            await c.onMove({from: r.move.slice(0, 2), to: r.move.slice(2, 4)});
            while (c.thinking) await w(50);
          }
          return {mate: c.chess.isCheckmate(), moves: c.moves(), stars: JSON.parse(localStorage.getItem('simba-mates') || '{}')};
        }''')
        check('Two rooks: mate with stars', mres['mate'] and mres['stars'].get('rr', 0) >= 1, mres)
        await pg.wait_for_timeout(500)
        await pg.screenshot(path='shots/mate-rr.png')
        await pg.close()
        check('No script errors', not errs, errs[:3])
        await b.close()
    print('SUMMARY', sum(res), '/', len(res))
asyncio.run(main())
import sys
sys.exit(0 if all(res) else 1)
