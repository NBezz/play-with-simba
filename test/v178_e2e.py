# Browser checks of version 178: theme puzzles missed come back on a schedule, accuracy per theme, mixed training
# that hides the theme until the end, and the weakest themes in the pupil's report to the coach.
import asyncio, sys, json, base64
from playwright.async_api import async_playwright
from browser import launch
BASE = 'http://localhost:4173'
res = []
def b64(o): return base64.urlsafe_b64encode(json.dumps(o, ensure_ascii=False).encode()).decode().rstrip('=')
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info, flush=True)
SOLVE = """async () => { const c = window.__simba.controller; for (let k = 0; k < 12 && !c.finished; k++) {
  while (c.busy) await new Promise(r => setTimeout(r, 100));
  const u = c.line[c.step]; if (!u || c.finished) break;
  await c.onMove({from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4]}); await new Promise(r => setTimeout(r, 900)); } return c.finished; }"""
async def main():
    async with async_playwright() as p:
        b = await launch(p)
        pg = await b.new_page(viewport={'width': 1280, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(BASE + '/ru-play-with-simba#daily'); await pg.evaluate("localStorage.clear(); localStorage.setItem('simba-rating', JSON.stringify({r: 900, n: 10, games: 0, puzzles: 10}))"); await pg.reload()
        await pg.wait_for_selector('.mix-train', timeout=10000)
        check('Mixed training offered above the themes', 'смешанная тренировка' in (await pg.inner_text('.mix-train')).lower())
        # a fork puzzle: show the solution, so it is missed
        await pg.wait_for_selector('.theme-btn', timeout=10000)
        await pg.click('.theme-btn:has-text("Вилка")'); await pg.wait_for_timeout(1500)
        first = await pg.evaluate("window.__simba.controller.p.slice(0, 4)")
        await pg.click('.puzzle-actions button:has-text("Показать решение")'); await pg.wait_for_timeout(4000)
        note = await pg.inner_text('.feedback')
        check('A missed puzzle is promised for tomorrow', 'вернётся завтра' in note, note)
        rep = await pg.evaluate("JSON.parse(localStorage.getItem('simba-theme-repeat'))")
        check('Kept for repeat with its theme', first[0] in rep and rep[first[0]]['th'] == 'fork' and rep[first[0]]['box'] == 0, rep)
        # four clean ones, so the fork has five tries: 4 of 5 clean
        for _ in range(4):
            await pg.click('.puzzle-actions button.strong'); await pg.wait_for_timeout(1500)
            await pg.evaluate(SOLVE); await pg.wait_for_timeout(400)
        st = await pg.evaluate("JSON.parse(localStorage.getItem('simba-theme-stat'))")
        check('Tries and clean tries per theme', st.get('fork') == {'a': 5, 'c': 4}, st)
        grid = await pg.inner_text('.theme-btn:has-text("Вилка")')
        check('Accuracy on the theme button', 'с первой попытки: 80%' in grid, grid)
        # tomorrow: the missed one is due; it comes first in the theme and in the mixed training
        await pg.evaluate(f"(() => {{ const a = JSON.parse(localStorage.getItem('simba-theme-repeat')); a['{first[0]}'].due = '2000-01-01'; localStorage.setItem('simba-theme-repeat', JSON.stringify(a)); localStorage.setItem('simba-theme-stat', JSON.stringify({{fork: {{a: 10, c: 3}}, pin: {{a: 6, c: 6}}}})); }})()")
        await pg.reload(); await pg.wait_for_selector('.mix-train', timeout=10000)
        mix = await pg.inner_text('.mix-train')
        check('Mixed box shows what is due', 'на повтор сегодня: 1' in mix, mix)
        weak = await pg.locator('.theme-btn.weak').all_inner_texts()
        check('A weak theme is marked', len(weak) == 1 and 'Вилка' in weak[0] and 'стоит потренировать' in weak[0], weak)
        await pg.click('.mix-train button'); await pg.wait_for_timeout(2000)
        kick = (await pg.inner_text('#panel-head .kicker')).lower()
        now = await pg.evaluate("window.__simba.controller.p[0]")
        check('Mixed training starts with the due repeat, theme hidden', now == first[0] and 'повтор' in kick and 'какая здесь идея' in kick and 'вилка' not in kick, [now, kick])
        check('No theme explanation shown while solving', await pg.locator('.feedback .theme-what').count() == 0)
        await pg.evaluate(SOLVE); await pg.wait_for_timeout(500)
        fb = await pg.inner_text('.feedback')
        check('After solving: the idea is named, the next repeat in 3 days', 'Это была идея: Вилка' in fb and 'через 3 дн' in fb, fb)
        rep = await pg.evaluate("JSON.parse(localStorage.getItem('simba-theme-repeat'))")
        check('Moved to the next box', rep[first[0]]['box'] == 1, rep)
        await pg.screenshot(path='shots/v178-mix.png')
        # next mixed puzzle: drawn from the themes, name still hidden
        await pg.click('.puzzle-actions button.strong'); await pg.wait_for_timeout(2000)
        kick = (await pg.inner_text('#panel-head .kicker')).lower()
        th = await pg.evaluate("window.__simba.controller.theme")
        check('Next mixed puzzle, theme hidden', 'какая здесь идея' in kick and th and th.lower() not in kick, [kick, th])
        # the pupil's summary: the weakest themes, and the coach's homework from them
        report = {'v': 1, 'k': 'report', 'd': '2026-12-01', 'r': 950, 'rd': 110, 'n': 14, 'w': {'hw': 3, 'clean': 1}, 'g': {'w': 2, 'd': 0, 'l': 4},
                  'e': {'games': 0}, 'hw': [], 'own': [0, 0, 0], 'rep': 0, 's': [1, 2], 'c': [9, 15], 'ch': [], 'cs': [], 'tw': [['skewer', 30, 10], ['pin', 50, 6], ['fork', 80, 5]]}
        await pg.goto('about:blank'); await pg.goto(BASE + '/ru-play-with-simba#report=j' + b64(report)); await pg.wait_for_selector('.report-dialog', timeout=10000); await pg.wait_for_timeout(800)
        txt = await pg.inner_text('.report-dialog')
        check('The report names the themes to work on', 'Темы, которые стоит подтянуть' in txt and 'Сквозной удар: 30%' in txt, txt[:600])
        await pg.click('[data-weak]'); await pg.wait_for_function("() => window.__simba.controller && window.__simba.controller.items && window.__simba.controller.items.length", timeout=15000)
        title = await pg.evaluate("window.__simba.controller.title")
        check('Coach homework built from the weak themes (under 60%), not the strong one', 'Сквозной удар' in title and 'Связка' in title and 'Вилка' not in title, title)
        await pg.close(); pg = await b.new_page(viewport={'width': 1280, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e)))
        # a phone's own summary carries its themes
        await pg.goto(BASE + '/ru-play-with-simba#daily'); await pg.evaluate("localStorage.setItem('simba-theme-stat', JSON.stringify({fork: {a: 10, c: 3}, pin: {a: 2, c: 0}}))")
        check('Errors-free so far', not errs, errs[:3])
        await b.close()
    print(f'SUMMARY {sum(res)} / {len(res)}'); sys.exit(0 if all(res) else 1)
asyncio.run(main())
