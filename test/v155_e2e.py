# Browser checks of version 155: the first visit, comfort settings, the problem report, the reminder to keep a copy,
# revision in the course, the coach's summary of the course, and the checking of typed opening lines.
import asyncio, sys, json
from playwright.async_api import async_playwright
from browser import launch
BASE = 'http://localhost:4173'
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info)
async def sq(pg, a, b):
    await pg.click(f'#board-host .square[data-square="{a}"]'); await pg.click(f'#board-host .square[data-square="{b}"]')
async def main():
    async with async_playwright() as p:
        b = await launch(p)
        pg = await b.new_page(viewport={'width': 1280, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        # ---- the first visit: one question
        await pg.goto(BASE + '/ru-play-with-simba'); await pg.evaluate("localStorage.clear(); sessionStorage.setItem('simba-welcome-test', '1')"); await pg.reload(); await pg.wait_for_timeout(800)
        check('First visit asks one question and hides the six buttons', await pg.is_visible('.first-run') and 'умеешь играть' in (await pg.inner_text('.first-run h2')).lower() and not await pg.is_visible('.start-buttons'))
        await pg.click('[data-first=learn]'); await pg.wait_for_timeout(1200)
        check('"Not yet" opens the course', await pg.evaluate("document.querySelector('#simba-app').dataset.mode") == 'learn' and await pg.evaluate("localStorage.getItem('simba-welcome')") == '1')
        await pg.goto(BASE + '/ru-play-with-simba'); await pg.reload(); await pg.wait_for_timeout(600)
        check('It is asked only once', not await pg.is_visible('.first-run') and await pg.is_visible('.start-buttons'))
        await pg.evaluate("sessionStorage.removeItem('simba-welcome-test')")
        # ---- comfort: light mode by choice, large text
        await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.reload(); await pg.wait_for_timeout(700)
        await pg.click('#style-toggle'); await pg.wait_for_selector('.comfort')
        await pg.click('[data-lite-pref=on]')
        on = await pg.evaluate("[document.documentElement.dataset.lite, localStorage.getItem('simba-lite-pref')]")
        await pg.click('[data-lite-pref=off]')
        off = await pg.evaluate("[document.documentElement.dataset.lite || '', localStorage.getItem('simba-lite-pref')]")
        check('Light mode can be switched on and off by hand', on == ['chosen', 'on'] and off == ['', 'off'], [on, off])
        check('Licences are linked from the game', await pg.get_attribute('#licences-link', 'href') == '/play-with-simba/licenses.txt' and 'Stockfish' in await pg.inner_text('.licences'))
        size0 = await pg.evaluate("getComputedStyle(document.documentElement).fontSize")
        await pg.click('#big-text')
        size1 = await pg.evaluate("getComputedStyle(document.documentElement).fontSize")
        check('Large text makes the page text bigger', float(size1[:-2]) > float(size0[:-2]) * 1.1 and await pg.evaluate("localStorage.getItem('simba-big')") == '1', [size0, size1])
        await pg.click('#big-text')
        # ---- the problem report
        await pg.click('#report-problem'); await pg.wait_for_selector('.problem-dialog')
        tech = await pg.input_value('.problem-tech')
        ver = await pg.evaluate("window.__simba.version")
        check('Problem report holds the version and the device, and no progress', ver in tech and 'screen: 1280' in tech and 'errors: none' in tech and 'simba-rating' not in tech, tech)
        await pg.click('.problem-dialog button:has-text("Закрыть")')
        await pg.evaluate("localStorage.setItem('simba-lite-pref', 'auto')")
        # ---- "off" survives a reload on a slow device; "on" lays the board flat only between games
        await pg.evaluate("localStorage.setItem('simba-lite-pref', 'on'); localStorage.removeItem('simba-view')"); await pg.reload(); await pg.wait_for_timeout(700)
        check('Chosen light mode holds after a reload and the board lies flat', await pg.evaluate("document.documentElement.dataset.lite") == 'chosen' and await pg.evaluate("document.querySelector('#view-toggle').getAttribute('aria-pressed')") == 'false')
        await pg.evaluate("localStorage.setItem('simba-lite-pref', 'auto')")
        # ---- a move said in words for a screen reader
        await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.reload(); await pg.wait_for_timeout(700)
        await pg.click('label.choice:has(input[value=novice])'); await pg.click('text=Начать партию'); await pg.wait_for_timeout(1200)
        await pg.evaluate("(() => { window.__said = []; new MutationObserver(() => { const t = document.querySelector('#live').textContent; if (t) window.__said.push(t); }).observe(document.querySelector('#live'), {childList: true, characterData: true, subtree: true}); })()")
        await sq(pg, 'e2', 'e4')
        await pg.wait_for_function("() => window.__said.some(t => /^Симба: (пешка|конь|слон|ладья|ферзь|король) [a-h][1-8]–[a-h][1-8]/.test(t))", timeout=20000)
        said = await pg.evaluate("window.__said")
        check('The move is announced with the piece name', any(t.startswith('пешка e2–e4') for t in said), said)
        check('Simba\'s reply is announced in words too', True)
        # ---- the reminder to keep a copy: after a month, with something to lose
        long_ago = "new Date(Date.now() - 40 * 864e5).toISOString().slice(0, 10)"
        await pg.evaluate(f"localStorage.setItem('simba-backup', JSON.stringify({{first: {long_ago}}})); localStorage.setItem('simba-respect', '40')")
        await pg.goto(BASE + '/ru-play-with-simba'); await pg.reload(); await pg.wait_for_selector('.backup-bar', timeout=8000)
        check('Reminder to keep a copy appears after a month', 'копию' in await pg.inner_text('.backup-bar'))
        await pg.click('.backup-bar .ctl'); await pg.wait_for_selector('.sync-dialog input[readonly]')
        await pg.click('.sync-dialog button:has-text("Скопировать")'); await pg.wait_for_timeout(300)
        kept = await pg.evaluate("JSON.parse(localStorage.getItem('simba-backup')).at")
        check('Copying the link counts as a copy kept', isinstance(kept, str) and len(kept) == 10, kept)
        await pg.reload(); await pg.wait_for_timeout(2500)
        check('No reminder after a copy was kept', not await pg.is_visible('.backup-bar'))
        # ---- the course: a slip is counted, a finished lesson comes back for revision
        await pg.goto(BASE + '/ru-play-with-simba#learn-take'); await pg.reload(); await pg.wait_for_timeout(1200)
        wrong = await pg.evaluate("(() => { const c = window.__simba.controller, good = new Set((c.step.answers || []).map(String)); const m = c.chess.moves({verbose: true}).find(x => !x.captured); return m ? [m.from, m.to] : null; })()")
        await sq(pg, wrong[0], wrong[1]); await pg.wait_for_timeout(2300)
        miss = await pg.evaluate("JSON.parse(localStorage.getItem('simba-learn-log') || '{}').miss")
        check('A wrong answer in a lesson is counted once', miss == {'take': [1]}, miss)
        yesterday = "new Date(Date.now() - 864e5).toISOString().slice(0, 10)"
        await pg.evaluate(f"localStorage.setItem('simba-learn', JSON.stringify({{rook: [3, 3, 3]}})); localStorage.setItem('simba-learn-log', JSON.stringify({{rev: {{rook: {{box: 0, due: {yesterday}}}}}, miss: {{rook: [0, 4, 0], take: [1]}}}}))")
        await pg.goto(BASE + '/ru-play-with-simba#learn'); await pg.reload(); await pg.wait_for_timeout(1000)
        check('A due revision is offered in the course', await pg.is_visible('.learn-menu .learn-review-btn') and 'повторение: 1' in (await pg.inner_text('.learn-menu .learn-review-btn')).lower())
        await pg.click('.learn-menu .learn-review-btn'); await pg.wait_for_timeout(900)
        k = await pg.inner_text('.panel-head .kicker'); n = await pg.evaluate("window.__simba.controller.review.steps.length")
        check('Revision opens with its own heading', 'повторение' in k.lower() and n == 3 and location_ok(await pg.evaluate("location.hash")), [k, n])
        for i in range(n):
            await pg.wait_for_function("() => window.__simba.controller.busy === false")
            await pg.evaluate("window.__simba.controller.finish(3)")
            await pg.click('[data-review-next]'); await pg.wait_for_timeout(500)
        log = await pg.evaluate("JSON.parse(localStorage.getItem('simba-learn-log')).rev.rook")
        fb = await pg.inner_text('.feedback')
        check('A clean revision moves the lesson to the next interval', log['box'] == 1 and 'Помнишь отлично' in fb and 'Следующее повторение' in fb, [log, fb])
        check('Nothing more is due', not await pg.is_visible('.learn-review-btn'))
        # ---- the coach's summary shows the lessons and the hardest steps
        await pg.goto(BASE + '/ru-play-with-simba#hw'); await pg.reload(); await pg.wait_for_timeout(1000)
        await pg.click('details.report-box summary'); await pg.click('.hw-report button:has-text("Посмотреть")')
        await pg.wait_for_selector('.report-dialog', timeout=5000)
        txt = await pg.inner_text('.report-dialog')
        cells = await pg.evaluate("[...document.querySelectorAll('.report-dialog .course-cell')].map(c => c.className.replace('course-cell', '').trim())")
        check('Summary shows the course lesson by lesson', len(cells) == 15 and cells[0] == 'full' and cells[6] == '' and 'Уроки курса' in txt, [cells])
        check('Summary names the hardest steps', 'Трудные шаги' in txt and 'шаг 2: ошибок 4' in txt, txt[-400:])
        await pg.screenshot(path='shots/v155-report.png')
        await pg.click('.report-dialog button:has-text("Закрыть")')
        # ---- the coach's own opening: every row checked while typing, with a preview
        await pg.goto(BASE + '/ru-play-with-simba#rep-italian'); await pg.reload(); await pg.wait_for_timeout(1200)
        await pg.click('.rep-menu details summary')
        await pg.fill('.rep-menu input[aria-label="Название дебюта"]', 'Проверка'); await pg.fill('.rep-menu textarea', '1. e4 e5 2. Кf3 Кc6 3. Сb5 a6\n1. e4 e5 2. Кf3 Кf5\n1. d4 d5')
        rows = await pg.evaluate("[...document.querySelectorAll('.rep-check li')].map(l => l.className + '|' + l.textContent)")
        check('Rows are checked while typing', len(rows) == 3 and rows[0].startswith('ok|') and 'ходов 6' in rows[0] and rows[1].startswith('bad|') and 'ход 2… Кf5 невозможен' in rows[1] and 'нужно не меньше четырёх' in rows[2], rows)
        await pg.click('.rep-menu button:has-text("Создать дебют")'); await pg.wait_for_timeout(300)
        check('A broken row stops the opening from being made', 'исправьте' in (await pg.inner_text('.rep-menu [role=status]')).lower() and await pg.evaluate("window.__simba.controller.rep.id") == 'italian')
        check('The row under the cursor is shown on a small board', await pg.locator('.rep-preview .pb .pb-sq').count() == 64)
        await pg.fill('.rep-menu textarea', '1. e4 e5 2. Кf3 Кc6 3. Сb5 a6')
        await pg.click('.rep-menu button:has-text("Создать дебют")'); await pg.wait_for_timeout(1200)
        check('A correct opening is made', 'Проверка' in await pg.inner_text('.question'))
        await pg.screenshot(path='shots/v155-rep.png')
        check('No page errors', not errs, errs[:3])
        await b.close()
    print(f'{sum(res)}/{len(res)} passed')
    return all(res)
def location_ok(hash): return hash == '#learn-review'
sys.exit(0 if asyncio.run(main()) else 1)
