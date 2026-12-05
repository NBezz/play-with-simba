# Browser check of v149: mate in two, the printable sheet with its QR code, the pupil's diary and diplomas,
# and the coach editor's help and mate-in-two check.
import asyncio, json, subprocess
from playwright.async_api import async_playwright
from browser import launch, PDF, NAME
BASE = 'http://localhost:4173'
res = []
def check(name, ok, info=''): res.append(ok); print('PASS' if ok else 'FAIL', name, '' if ok else info)
M2 = 'r5k1/ppq3pp/n1p2p2/3b2BB/3P4/P3Q3/5PPP/4R1K1 w'
code = subprocess.run(['node', '-e', f"import('./src/homework.js').then(m => process.stdout.write(m.encodeSet({{title: 'Мат в два хода', date: '2026-12-06', positions: [['{M2}', 'm2'], ['4k3/8/4K3/8/8/8/R7/8 w', 'm1']]}})))"], capture_output=True, text=True).stdout
# n positions marked solved across the built-in sets, oldest first
FAKE = '''n => { const ids = ['2026-10-27','2026-10-29','2026-11-03','2026-11-05-b','2026-11-05-q','2026-11-10','2026-11-18'], sizes = [5,7,6,6,9,9,9], a = {};
  for (let k = 0, left = n; k < ids.length && left > 0; k++) { const r = {}, tm = {}; for (let i = 0; i < sizes[k] && left > 0; i++, left--) { r[i] = i % 3 ? 's' : 'm'; tm[i] = 30; } a[ids[k]] = {r, tm}; }
  localStorage.setItem('simba-hw', JSON.stringify(a)); }'''

async def main():
    async with async_playwright() as p:
        b = await launch(p)
        errs = []
        pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(BASE + '/ru-play-with-simba'); await pg.evaluate('localStorage.clear()')
        # mate in two from a coach's link
        await pg.goto(BASE + '/ru-play-with-simba#hw=' + code); await pg.reload()
        await pg.wait_for_function('window.__simba.controller && window.__simba.controller.set', timeout=8000)
        head = (await pg.inner_text('#panel-head')).lower()
        check('Mate in two: the task is shown', 'мат в 2 хода' in head, head)
        o = await pg.evaluate('''async () => { const c = window.__simba.controller, w = ms => new Promise(r => setTimeout(r, ms));
          await c.onMove({from: 'e3', to: 'e4'}); const fb = document.querySelector('.feedback').innerText; await w(2700);
          const back = c.chess.fen().split(' ')[0];
          await c.onMove({from: 'e3', to: 'e8'}); const fb2 = document.querySelector('.feedback').innerText;
          for (let i = 0; i < 80 && (c.busy || c.chess.turn() !== c.me); i++) await w(100);
          const mate = c.chess.moves({verbose: true}).find(m => m.san.endsWith('#'));
          await c.onMove({from: mate.from, to: mate.to}); await w(300);
          return {fb, back, fb2, done: c.done, mate: c.chess.isCheckmate(), r: JSON.parse(localStorage.getItem('simba-hw'))[c.set.id]}; }''')
        check('Mate in two: a move without a forced mate is refused', 'мата в 2 хода нет' in o['fb'] and o['back'] == M2.split(' ')[0], o)
        check('Mate in two: the key, Simba defends, then mate', 'Симба защищается' in o['fb2'] and o['done'] and o['mate'] and o['r']['r']['0'] == 'm', o)
        check('Link set remembered for the diary', o['r'].get('meta', {}).get('title') == 'Мат в два хода', o['r'])
        # the printable sheet of the first set, with answers and a QR code
        await pg.goto(BASE + '/ru-play-with-simba#hw-2026-10-27'); await pg.reload()
        await pg.wait_for_function('window.__simba.controller && window.__simba.controller.set', timeout=8000)
        await pg.evaluate('window.__simbaNoPrint = true')
        await pg.check('.hw-tools input[type=checkbox]')
        await pg.click('text=Распечатать лист')
        await pg.wait_for_selector('.print-sheet.hw-sheet', state='attached', timeout=5000)
        sheet = await pg.evaluate('''() => { const s = document.querySelector('.print-sheet'); return {figs: s.querySelectorAll('figure').length, qr: !!s.querySelector('.hw-sheet-qr svg'), text: s.innerText, boards: s.querySelectorAll('.pb-sq').length}; }''')
        check('Sheet: 5 diagrams, QR code, answers', sheet['figs'] == 5 and sheet['qr'] and 'Ra8#' in sheet['text'] and 'Rxa7#' not in sheet['text'] and sheet['boards'] == 320, {k: v for k, v in sheet.items() if k != 'text'})
        check('Sheet: title, coach, date, name line', '1.1. Матует ладья' in sheet['text'] and 'Михаила Исхакова' in sheet['text'] and '27 октября 2026' in sheet['text'] and 'Имя:' in sheet['text'], sheet['text'][:300])
        await pg.emulate_media(media='print')
        await pg.screenshot(path='shots/sheet-print.png', full_page=True)
        if PDF:
            pdf = await pg.pdf(format='A4', print_background=True)
            open('shots/sheet.pdf', 'wb').write(pdf)
            check('Sheet prints to a one-page A4 PDF', pdf.count(b'/Type /Page') - pdf.count(b'/Type /Pages') == 1, len(pdf))
        await pg.emulate_media(media='screen')
        await pg.evaluate("window.dispatchEvent(new Event('afterprint'))")
        check('Sheet removed after printing', await pg.locator('.print-sheet').count() == 0)
        # the diary: 26 solved positions earn the first diploma; the month's report for the coach
        await pg.evaluate(FAKE, 26); await pg.reload()
        await pg.wait_for_function('window.__simba.controller && window.__simba.controller.set', timeout=8000)
        diary = await pg.inner_text('.hw-diary')
        check('Diary: totals and the next diploma', 'Решено позиций: 26' in diary and 'Следующая грамота за 50' in diary, diary[:300])
        href = await pg.get_attribute('.hw-month a.ctl', 'href')
        import urllib.parse
        rep = urllib.parse.unquote(href.split('text=')[1])
        check('Month report: lines per set, totals, link', 'Дневник за ноябрь 2026' in rep and '18 ноября' in rep and 'Всего: решено' in rep and '#hw' in rep, rep)
        await pg.evaluate('window.__simbaNoPrint = true')
        await pg.click('text=Грамота: 25 позиций')
        dip = await pg.inner_text('.print-sheet.hw-diploma')
        check('Diploma: title, club, 25 positions, coach', 'грамота' in dip.lower() and '25 решённых позиций' in dip and 'Михаила Исхакова' in dip and 'Цамерет-Дюна' in dip, dip)
        await pg.emulate_media(media='print')
        await pg.screenshot(path='shots/diploma-print.png', full_page=True)
        if PDF:
            pdf = await pg.pdf(format='A4', print_background=True)
            open('shots/diploma.pdf', 'wb').write(pdf)
            check('Diploma prints on one A4 page', pdf.count(b'/Type /Page') - pdf.count(b'/Type /Pages') == 1)
        await pg.emulate_media(media='screen'); await pg.evaluate("window.dispatchEvent(new Event('afterprint'))")
        # crossing 25 while solving shows the diploma banner
        await pg.evaluate(FAKE, 24); await pg.evaluate("(() => { const a = JSON.parse(localStorage.getItem('simba-hw')); delete a['2026-10-27']; localStorage.setItem('simba-hw', JSON.stringify(a)); })()")
        # add 5 more elsewhere so that 24 are solved outside the first set
        await pg.evaluate("(() => { const a = JSON.parse(localStorage.getItem('simba-hw')); a['2026-11-24'] = {r: {0:'s',1:'s',2:'s',3:'s',4:'s'}, tm: {}}; localStorage.setItem('simba-hw', JSON.stringify(a)); })()")
        await pg.goto(BASE + '/ru-play-with-simba#hw-2026-10-27'); await pg.reload()
        await pg.wait_for_function('window.__simba.controller && window.__simba.controller.set', timeout=8000)
        n = await pg.evaluate("Object.values(JSON.parse(localStorage.getItem('simba-hw'))).reduce((n, r) => n + Object.values(r.r).filter(x => x === 's' || x === 'm').length, 0)")
        await pg.evaluate("window.__simba.controller.onMove({from: 'a2', to: 'a8'})")
        try: await pg.wait_for_function("(document.querySelector('.mission-banner')?.innerText || '').includes('25')", timeout=8000)
        except Exception: pass
        bn = await pg.inner_text('.mission-banner') if await pg.locator('.mission-banner').count() else ''
        check('Diploma banner when the 25th position is solved', n == 24 and 'Грамота за 25' in bn, [n, bn])
        await pg.screenshot(path='shots/hw-diary-1440.png')
        # the coach editor: help open for a new set; mate in two checked
        await pg.evaluate("localStorage.removeItem('simba-coach')")
        await pg.goto(BASE + '/ru-play-with-simba#coach'); await pg.reload()
        await pg.wait_for_selector('.coach-grid', timeout=8000)
        how = await pg.evaluate("(() => { const d = document.querySelector('.coach-how'); return {open: d.open, n: d.querySelectorAll('li').length, text: d.innerText}; })()")
        check('Editor: help open, six steps', how['open'] and how['n'] == 6 and 'редактору сайта' in how['text'], how)
        await pg.select_option('.coach select', 'm2')
        await pg.fill('.coach-fen input', M2); await pg.click('button:has-text("Загрузить")')
        await pg.click('button:has-text("Проверить и добавить")'); await pg.wait_for_timeout(1500)
        fb = await pg.inner_text('.coach .feedback')
        check('Editor: mate in two found', 'Мат в 2 хода, первый ход: Qe8+' in fb, fb)
        await pg.fill('.coach-fen input', '4k3/8/4K3/8/8/8/R7/8 w'); await pg.click('button:has-text("Загрузить")')
        await pg.click('button:has-text("Проверить и добавить")'); await pg.wait_for_timeout(800)
        fb = await pg.inner_text('.coach .feedback')
        check('Editor: a mate in one is not a mate in two', 'нет мата в 2 хода' in fb, fb)
        # mobile layout of the homework screen with the diary
        pg2 = await b.new_page(viewport={'width': 390, 'height': 844})
        pg2.on('pageerror', lambda e: errs.append(str(e)))
        await pg2.goto(BASE + '/ru-play-with-simba#hw-2026-10-27'); await pg2.wait_for_timeout(1500)
        w = await pg2.evaluate('document.documentElement.scrollWidth')
        check('Mobile: no sideways scroll', w <= 390, w)
        await pg2.screenshot(path='shots/hw-v149-390.png', full_page=True)
        for lg in ['', 'he-', 'fr-']:
            pg3 = await b.new_page(viewport={'width': 1280, 'height': 800})
            pg3.on('pageerror', lambda e: errs.append(str(e)))
            await pg3.goto(BASE + f'/{lg}play-with-simba#hw-2026-11-10'); await pg3.wait_for_timeout(1200)
            ok = await pg3.locator('.hw-diary').count() == 1 and await pg3.locator('.hw-tools button').count() == 1
            check(f'{lg or "en-"}: diary and print button', ok)
            await pg3.close()
        check('No page errors', not errs, errs)
        await b.close()
    print(f'{sum(res)}/{len(res)} passed')
asyncio.run(main())
import sys
sys.exit(0 if all(res) else 1)
