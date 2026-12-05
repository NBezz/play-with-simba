# Browser check of the coach's homework: the dated archive, solving mates and forks, the report for the coach,
# the coach's editor and its link, a broken link, and the entry points.
import asyncio
from playwright.async_api import async_playwright
from browser import launch, PDF, NAME
BASE = 'http://localhost:4173'
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info)

WAIT = 'async ms => new Promise(r => setTimeout(r, ms))'
# plays a position to the end: the book move first, then (for forks) whatever wins material after Simba's reply
SOLVE = '''async () => {
  const c = window.__simba.controller, wait = ms => new Promise(r => setTimeout(r, ms));
  const uci = san => { const ch = new c.chess.constructor(c.chess.fen()); const m = ch.move(san); return {from: m.from, to: m.to, promotion: m.promotion}; };
  await c.onMove(uci(c.p[2]));
  for (let i = 0; i < 80 && !c.done && (c.busy || c.chess.turn() !== c.me); i++) await wait(100);
  if (!c.done) {
    const ms = c.chess.moves({verbose: true}), cap = ms.filter(m => m.captured).sort((a, b) => 'pnbrq'.indexOf(b.captured) - 'pnbrq'.indexOf(a.captured))[0];
    await c.onMove(cap || ms[0]);
    for (let i = 0; i < 80 && !c.done; i++) await wait(100);
  }
  return {done: c.done, fb: document.querySelector('.feedback').innerText, rec: JSON.parse(localStorage.getItem('simba-hw') || '{}')[c.set.id]};
}'''

async def main():
    async with async_playwright() as p:
        b = await launch(p)
        errs = []
        pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(BASE + '/ru-play-with-simba')
        await pg.evaluate('localStorage.clear()')
        await pg.reload()
        home = await pg.inner_text('.start-buttons')
        check('Home: coach homework button with the full name, no long dash', 'задания тренера' in home.lower() and 'михаил исхаков' in home.lower() and '—' not in home, home)
        await pg.click('[data-start=hw]')
        await pg.wait_for_function('window.__simba.controller && window.__simba.controller.set', timeout=8000)
        await pg.wait_for_timeout(800)
        check('Opens the newest set', pg.url.endswith('#hw-2026-12-03'), pg.url)
        headt = await pg.inner_text('#panel-head')
        headt = headt.lower()
        check('Head: date, topic, task, side, number', '3 декабря 2026' in headt and 'маты ферзём' in headt and 'мат в 1 ход' in headt and 'ход чёрных' in headt and '№ 36' in headt, headt)
        arch = await pg.inner_text('.hw-archive')
        check('Archive: since 27 October, 10 sets, 85 positions', 'С 27 октября 2026' in arch and 'заданий: 10' in arch and 'позиций: 85' in arch, arch[:300])
        items = await pg.locator('.hw-item').count()
        check('Archive lists 10 sets', items == 10, items)
        first = await pg.inner_text('.hw-list li:first-child')
        last = await pg.inner_text('.hw-list li:last-child')
        check('Newest first, oldest last', 'новое' in first.lower() and '27' in last and 'Матует ладья' in last, [first, last])
        await pg.screenshot(path='shots/hw-1440.png')
        # the article about the coach: only checked facts, no unconfirmed titles, a link to the club page
        await pg.click('.hw-coach summary')
        coach = await pg.inner_text('.hw-coach')
        check('Coach article: name, pupils first, title', 'Михаил Исхаков' in coach and 'первые места на всеизраильских' in coach and 'чемпионатах мира и Европы' in coach and 'FIDE Instructor' in coach, coach[:200])
        panel_text = await pg.inner_text('#simba-app')
        check('No long dashes in the homework screen', '—' not in (await pg.inner_text('#panel-head')) + (await pg.inner_text('#panel')), [l for l in panel_text.split('\n') if '—' in l][:5])
        check('Coach article: no unconfirmed claims', 'бывший чемпион Израиля' not in coach and 'Краков' not in coach and 'лиценз' not in coach.lower(), coach)
        links = await pg.evaluate("[...document.querySelectorAll('.hw-coach-links a')].map(a => [a.textContent, a.href])")
        check('Coach article: coach page, newspaper article, FIDE', [l[1] for l in links] == ['https://tsamerethashivyon.com/ru-chess-iskhakov', 'https://www.kan-ashdod.co.il/news/173378', 'https://ratings.fide.com/profile/2807467'] and links[0][0] == 'Страница тренера', links)
        await pg.screenshot(path='shots/hw-coach-1440.png')
        # the first set: a wrong move, then the mate
        await pg.click('.hw-list li:last-child .hw-item')
        await pg.wait_for_timeout(600)
        check('Choosing a set changes the address', pg.url.endswith('#hw-2026-10-27'), pg.url)
        o = await pg.evaluate('''async () => { const c = window.__simba.controller, w = ms => new Promise(r => setTimeout(r, ms));
          await c.onMove({from: 'a2', to: 'a7'}); const fb = document.querySelector('.feedback').innerText; const marks = [...document.querySelectorAll('.square[data-mark=escape]')].length; await w(2700);
          const back = c.chess.fen(); await c.onMove({from: 'a2', to: 'a8'}); await w(300);
          return {fb, back, fb2: document.querySelector('.feedback').innerText, rec: JSON.parse(localStorage.getItem('simba-hw'))['2026-10-27']}; }''')
        check('Not-mate is refused, explained and taken back', 'не мат' in o['fb'] and 'даже не шах' in o['fb'] and o['back'].startswith('4k3/8/4K3/8/8/8/R7/8 w'), o)
        check('Mate is accepted, marked as solved after a mistake', 'Мат! Верно' in o['fb2'] and o['rec']['r'].get('0') == 'm', o)
        for k in range(1, 5):
            await pg.evaluate(f'window.__simba.controller.open({k})')
            await pg.wait_for_timeout(300)
            r = await pg.evaluate(SOLVE)
        check('Whole set solved', r['done'] and len(r['rec']['r']) == 5, r)
        summ = await pg.inner_text('.hw-summary')
        href = await pg.get_attribute('.hw-summary a.ctl', 'href')
        check('Summary: 5 of 5, 4 at the first try', 'решено 5 из 5' in summ and 'с первой попытки 4' in summ, summ)
        check('Send to the coach: WhatsApp with the report and the link', href.startswith('https://wa.me/?text=') and '%23hw-2026-10-27' in href and '%D0%97%D0%B0%D0%B4%D0%B0%D0%BD%D0%B8%D0%B5' in href, href[:200])
        dots = await pg.evaluate("[...document.querySelectorAll('.hw-dot')].map(d => d.className)")
        check('Dots show the results', dots[0].startswith('hw-dot m') and all(' s' in d for d in dots[1:]), dots)
        await pg.screenshot(path='shots/hw-done-1440.png')
        # a fork: the book move, Simba answers, the pupil takes the rook
        await pg.goto(BASE + '/ru-play-with-simba#hw-2026-11-18')
        await pg.wait_for_function('window.__simba.controller && window.__simba.controller.set', timeout=8000)
        await pg.evaluate('window.__simba.controller.open(1)'); await pg.wait_for_timeout(300)
        r = await pg.evaluate(SOLVE)
        check('Pawn fork: solved in two moves', r['done'] and r['rec']['r'].get('1') == 's' and 'Решено' in r['fb'], r)
        # a weak move in a fork is refused after Simba checks it
        await pg.evaluate('window.__simba.controller.open(3)'); await pg.wait_for_timeout(300)
        o = await pg.evaluate('''async () => { const c = window.__simba.controller, w = ms => new Promise(r => setTimeout(r, ms));
          await c.onMove({from: 'g5', to: 'h5'}); for (let i = 0; i < 60 && !document.querySelector('.feedback .wrong'); i++) await w(100);
          const fb = document.querySelector('.feedback').innerText; await w(1300); return {fb, fen: c.chess.fen(), done: c.done}; }''')
        check('Fork: a weak move is refused and taken back', 'спасается' in o['fb'] and o['fen'].startswith('8/4r1k1/8/5PK1/6P1') and not o['done'], o)
        # show the solution: the whole line is played and the position counts as seen
        o = await pg.evaluate('''async () => { const c = window.__simba.controller, w = ms => new Promise(r => setTimeout(r, ms));
          await c.reveal(); for (let i = 0; i < 80 && !c.done; i++) await w(100); return {done: c.done, n: c.chess.history().length, r: JSON.parse(localStorage.getItem('simba-hw'))['2026-11-18'].r}; }''')
        check('Show solution plays the line, counts as seen', o['done'] and o['n'] == 3 and o['r'].get('3') == 'r', o)
        # the coach's editor: load a position, check it, make a link, open it as a pupil
        await pg.goto(BASE + '/ru-play-with-simba#coach')
        await pg.wait_for_selector('.coach-grid', timeout=8000)
        await pg.fill('.coach-row input[type=text]', 'Мат ладьёй — проверка')
        await pg.fill('.coach-fen input', '4k3/8/4K3/8/8/8/R7/8 w - - 0 1')
        await pg.click('button:has-text("Загрузить")')
        await pg.click('button:has-text("Проверить и добавить")')
        await pg.wait_for_timeout(300)
        fb = await pg.inner_text('.coach .feedback')
        check('Editor: mate in one found', 'Ra8#' in fb, fb)
        # a position without mate is refused; a fork task is checked by Simba
        await pg.fill('.coach-fen input', '8/8/2pkp3/3p4/3R1K2/5P2/8/8 b')
        await pg.click('button:has-text("Загрузить")')
        await pg.click('button:has-text("Проверить и добавить")'); await pg.wait_for_timeout(300)
        fb = await pg.inner_text('.coach .feedback')
        check('Editor: no mate is refused', 'нет мата' in fb, fb)
        await pg.select_option('.coach select', 'w')
        await pg.click('button:has-text("Проверить и добавить")')
        await pg.wait_for_function("document.querySelector('.coach .feedback').innerText.includes('Добавлено')", timeout=15000)
        fb = await pg.inner_text('.coach .feedback')
        check('Editor: Simba checks a win task', 'e5+' in fb, fb)
        # placing pieces by hand: a third king is impossible, a piece on a square appears in the FEN
        await pg.click('.coach-tool[aria-label*="ферзь"]') if await pg.locator('.coach-tool[aria-label*="ферзь"]').count() else None
        await pg.click('.coach-grid .sq >> nth=0')
        fen = await pg.evaluate('window.__simba.controller.fen()')
        check('Editor: tapping places the chosen piece', fen.startswith('Q') or fen.startswith('q'), fen)
        n = await pg.locator('.coach-items li').count()
        url = await pg.input_value('.coach-link input')
        check('Editor: two positions and a link', n == 2 and '#hw=' in url, [n, url[:80]])
        await pg.screenshot(path='shots/coach-1440.png')
        await pg.click('text=Открыть как ученик')
        await pg.wait_for_timeout(600)
        headt = await pg.inner_text('#panel-head')
        check('Link set opens with the coach title', 'Мат ладьёй — проверка' in headt and '#hw=' in pg.url, headt)
        r = await pg.evaluate('''async () => { const c = window.__simba.controller, w = ms => new Promise(r => setTimeout(r, ms));
          await c.onMove({from: 'a2', to: 'a8'}); await w(300); return {done: c.done, id: c.set.id}; }''')
        check('Link set: solving works', r['done'] and r['id'].startswith('link-'), r)
        # the same link in a fresh page
        pg2 = await b.new_page(viewport={'width': 390, 'height': 844})
        pg2.on('pageerror', lambda e: errs.append(str(e)))
        await pg2.goto(url.replace('http://localhost:4173', BASE))
        await pg2.wait_for_function('window.__simba.controller && window.__simba.controller.set', timeout=8000)
        n2 = await pg2.evaluate('window.__simba.controller.set.positions.length')
        check('Link works on another device (2 positions)', n2 == 2, n2)
        await pg2.wait_for_timeout(500)
        await pg2.screenshot(path='shots/hw-link-390.png', full_page=True)
        # a broken link says so and shows the newest set
        await pg2.goto(BASE + '/ru-play-with-simba#hw=AAAAAAAAAAAAzzzz')
        await pg2.reload()
        await pg2.wait_for_function('window.__simba.controller && window.__simba.controller.set', timeout=8000)
        t = await pg2.inner_text('#simba-app')
        check('Broken link: message and the newest set', 'повреждена' in t and await pg2.evaluate('window.__simba.controller.set.id') == '2026-12-03', t[:200])
        # mobile: the archive and the dots
        await pg2.goto(BASE + '/ru-play-with-simba#hw-2026-11-26')
        await pg2.reload(); await pg2.wait_for_timeout(1200)
        w = await pg2.evaluate('document.documentElement.scrollWidth')
        check('Mobile: no sideways scroll', w <= 390, w)
        await pg2.screenshot(path='shots/hw-390.png', full_page=True)
        # the daily screen points to the homework
        await pg2.goto(BASE + '/ru-play-with-simba#daily'); await pg2.reload(); await pg2.wait_for_timeout(1500)
        t = await pg2.inner_text('#panel')
        t = t.lower()
        check('Daily screen: homework card', 'задания старшего тренера михаила' in t and 'открыть задания' in t and 'последнее задание: 3 декабря' in t, t[:300])
        # other languages
        for lg, word in [('', 'coach'), ('he-', 'המאמן'), ('fr-', 'entraîneur')]:
            pg3 = await b.new_page(viewport={'width': 1280, 'height': 800})
            pg3.on('pageerror', lambda e: errs.append(str(e)))
            await pg3.goto(BASE + f'/{lg}play-with-simba#hw-2026-10-29')
            await pg3.wait_for_timeout(1200)
            t = (await pg3.inner_text('#simba-app')).lower()
            check(f'{lg or "en-"}: homework page in its language', word in t and '29' in t, t[:200])
            if lg == 'he-': await pg3.screenshot(path='shots/hw-he.png')
            await pg3.close()
        check('No page errors', not errs, errs)
        await b.close()
    print(f'{sum(res)}/{len(res)} passed')
asyncio.run(main())
import sys
sys.exit(0 if all(res) else 1)
