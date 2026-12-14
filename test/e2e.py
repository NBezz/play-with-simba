import asyncio, json, re, gzip, sys
from playwright.async_api import async_playwright
from browser import launch, PDF, NAME, SLOW

BASE = 'http://localhost:4173'
results = []
def check(name, ok, detail=''):
    results.append((name, bool(ok), detail))
    print(('PASS ' if ok else 'FAIL ') + name + (' — ' + str(detail) if detail else ''), flush=True)

async def click_sq(pg, sq):
    await pg.click(f'#board-host .square[data-square="{sq}"]')

async def fen(pg):
    return await pg.evaluate('window.__simba.controller.chess.fen()')

async def main():
    async with async_playwright() as p:
        b = await launch(p, system_chrome=True)
        errors = []
        def watch(pg):
            pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' and '404' not in m.text else None)

        # ---------- puzzle 1: spoilers, wrong move, right move ----------
        pg = await b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True)
        watch(pg)
        # test/fixtures/ru-schedule.html announces the Hanukkah tournament on Friday 11 December 2026, 10:00 (Israel):
        # this page lives on that morning, before it starts. Only the date is fixed; timers and animations keep running.
        # (The page after Hanukkah below has its own date, 14 December.)
        await pg.clock.set_fixed_time('2026-12-11T08:00:00+02:00')
        await pg.goto(BASE + '/ru-play-with-simba#position-1'); await pg.wait_for_timeout(400)
        html = await pg.evaluate('document.body.innerHTML')
        check('No answer in the DOM before solving (Nxb5 / 35.)', 'Nxb5' not in html and '35.' not in html and '35…' not in html)
        await click_sq(pg, 'c5'); await click_sq(pg, 'b5')
        await pg.wait_for_timeout(900)
        msg = await pg.inner_text('.feedback')
        check('Wrong legal move (Qxb5) explained', 'Сарана сыграл иначе' in msg, msg)
        await pg.wait_for_timeout(1200)
        check('Position restored after wrong move', await fen(pg) == 'r1q3k1/2P2pp1/5n1p/1rQp4/2nPpB2/2N4P/5PP1/5RK1 w - - 0 35')
        await pg.click('text=Подсказка'); await pg.click('text=Подсказка')
        check('Second hint highlights the knight on c3', await pg.get_attribute('#board-host .square[data-square="c3"]', 'data-mark') == 'hint')
        await pg.screenshot(path='shots/m-puzzle-hint.png')
        await click_sq(pg, 'c3'); await click_sq(pg, 'b5')
        await pg.wait_for_timeout(900)
        txt = await pg.inner_text('.feedback')
        check('Right move accepted', 'Именно так сыграл Сарана' in txt, txt.split('\n')[0])
        check('Final position equals file (puzzle 1)', await pg.get_attribute('#simba-app', 'data-verified') == 'yes')
        href = await pg.get_attribute('.feedback a', 'href')
        check('Link to the moment in the Russian analysis', href == '/ru-game-analysis/jerusalem-masters-2026/cYobFoeu#ply-69', href)
        await pg.screenshot(path='shots/m-puzzle-solved.png')

        # ---------- puzzle 2: keyboard + promotion choice ----------
        await pg.goto(BASE + '/ru-play-with-simba#position-2'); await pg.reload(); await pg.wait_for_timeout(400)
        await pg.focus('#board-host .square[tabindex="0"]')
        start = await pg.evaluate('document.activeElement.dataset.square')
        # walk to a2 with arrow keys (board is shown from Black's side)
        async def walk_to(target):
            for _ in range(20):
                cur = await pg.evaluate('document.activeElement.dataset.square')
                if cur == target: return True
                f, r = 'abcdefgh'.index(cur[0]), int(cur[1]); tf, tr = 'abcdefgh'.index(target[0]), int(target[1])
                # black orientation: ArrowRight goes toward a-file, ArrowUp toward rank 1
                if f != tf: await pg.keyboard.press('ArrowLeft' if tf > f else 'ArrowRight')
                elif r != tr: await pg.keyboard.press('ArrowDown' if tr > r else 'ArrowUp')
            return False
        await walk_to('a2'); await pg.keyboard.press('Enter')
        await walk_to('a1'); await pg.keyboard.press('Enter')
        await pg.wait_for_timeout(200)
        check('Promotion picker opens from keyboard', await pg.is_visible('.promo'))
        await pg.click('.promo-choice[data-piece="br"]')
        await pg.wait_for_timeout(300)
        msg = await pg.inner_text('.feedback')
        check('Under-promotion explained as a different choice', 'другую фигуру' in msg, msg)
        await pg.wait_for_timeout(1200)
        await walk_to('a2'); await pg.keyboard.press('Enter'); await walk_to('a1'); await pg.keyboard.press('Enter')
        await pg.wait_for_timeout(150)
        await pg.keyboard.press('Enter')  # focus is on the queen choice
        await pg.wait_for_timeout(900)
        check('Puzzle 2 solved with the keyboard, final position matches file', await pg.get_attribute('#simba-app', 'data-verified') == 'yes')

        # ---------- puzzle 3: reveal ----------
        await pg.goto(BASE + '/ru-play-with-simba#position-3'); await pg.reload(); await pg.wait_for_timeout(400)
        await pg.click('text=Показать ход из партии'); await pg.wait_for_timeout(1000)
        t = await pg.inner_text('.feedback')
        check('Reveal shows the move and the idea', 'f1=Q+' in t and 'мат' in t, t.replace('\n', ' | ')[:160])
        check('Final position equals file (puzzle 3)', await pg.get_attribute('#simba-app', 'data-verified') == 'yes')
        check('Next steps appear after several positions', await pg.is_visible('#next-steps'))
        await pg.wait_for_timeout(800)
        ns = await pg.inner_text('#next-steps')
        donate = await pg.get_attribute('#next-steps [data-give]', 'href')
        check('Donation link from the Russian site button', donate == 'https://secured.israelgives.org/ru/give/makedonation?pp=1&fb=1&MakeDonation=1&AmutaGovId=580820975', donate)
        check('Next club event read from the calendar (before Hanukkah)', 'Хануке' in ns, ns.replace('\n', ' | '))
        await pg.screenshot(path='shots/m-next-steps.png', full_page=False)
        await pg.close()

        # ---------- calendar after Hanukkah ----------
        pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        watch(pg)
        await pg.clock.install(time='2026-12-14T09:00:00+02:00')
        await pg.goto(BASE + '/ru-play-with-simba#position-1'); await pg.wait_for_timeout(300)
        for i in range(2):
            await pg.click('text=Показать ход из партии'); await pg.wait_for_timeout(900)
            if i == 0: await pg.click('.ctl.strong'); await pg.wait_for_timeout(300)
        await pg.wait_for_timeout(800)
        ns = await pg.inner_text('#next-steps')
        check('After Hanukkah: shows next real chess class instead', 'ближайшее занятие шахматами' in ns.lower() and 'Хануке' not in ns and 'null' not in ns, ns.replace('\n', ' | '))
        await pg.close()

        # ---------- bot game: Black, bot moves first; undo; restart while thinking ----------
        pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        watch(pg)
        sizes = {}
        pg.on('response', lambda r: sizes.__setitem__(r.url, r))
        await pg.goto(BASE + '/ru-play-with-simba'); await pg.wait_for_timeout(300)
        await pg.click('[data-start=play]')
        await pg.click('label.choice:has(input[value=b])')
        await pg.click('text=Начать партию')
        await pg.wait_for_function('window.__simba.controller.chess.history().length === 1', timeout=5000)
        check('Playing Black: Simba makes the first move', True, await pg.evaluate('window.__simba.controller.chess.history()[0]'))
        check('Board flipped for Black', await pg.evaluate("document.querySelector('#board-host .square').dataset.square") == 'h1')
        await pg.wait_for_timeout(500)
        legal = await pg.evaluate("window.__simba.controller.chess.moves({verbose:true}).find(m=>m.piece==='p'&&!m.captured)")
        await click_sq(pg, legal['from']); await click_sq(pg, legal['to'])
        await pg.wait_for_function('window.__simba.controller.chess.history().length === 3', timeout=5000)
        await pg.click('text=Отменить ход')
        await pg.wait_for_timeout(200)
        check('Take back removes my move and Simba’s reply', await pg.evaluate('window.__simba.controller.chess.history().length') == 1)
        # restart while Simba is thinking (experienced level thinks ~1.6 s)
        await pg.click('text=Новая партия')
        await pg.click('label.choice:has(input[value=w])'); await pg.click('label.choice:has(input[value=expert])')
        await pg.click('text=Начать партию')
        await click_sq(pg, 'e2'); await click_sq(pg, 'e4')
        # (polled, not a fixed wait: on a slow machine a fixed wait can outlast Simba's thinking)
        try:
            await pg.wait_for_function("() => document.querySelector('#simba-app').hasAttribute('data-thinking')", timeout=3000)
            thinking = True
        except Exception:
            thinking = False
        # board still responds: the page can be clicked and controls react while the engine searches
        t0 = await pg.evaluate('performance.now()')
        await click_sq(pg, 'd2')
        t1 = await pg.evaluate('performance.now()')
        check('Board responds while Simba thinks', thinking and (t1 - t0) < 300 * SLOW, f'thinking={thinking}, click handled in {int(t1-t0)} ms')
        await pg.click('text=Новая партия')
        await pg.click('text=Начать партию')
        await pg.wait_for_timeout(2500)
        h0 = await pg.evaluate('window.__simba.controller.chess.history()')
        # and a restart pressed while the piece is still sliding
        await click_sq(pg, 'd2'); await click_sq(pg, 'd4'); await pg.wait_for_timeout(60)
        await pg.click('text=Новая партия'); await pg.click('text=Начать партию'); await pg.wait_for_timeout(2500)
        h = await pg.evaluate('window.__simba.controller.chess.history()')
        check('New game during thinking: old reply discarded', h == [] and h0 == [], (h0, h))
        # special moves through the board UI
        await pg.evaluate("window.__simba.controller.testPosition('r3k2r/pppq1ppp/2n2n2/2bpp3/2BPP1b1/2N2N2/PPPQ1PPP/R3K2R w KQkq - 0 1','w')")
        await click_sq(pg, 'e1'); await click_sq(pg, 'g1'); await pg.wait_for_timeout(100)
        f = await fen(pg)
        check('Castling by moving the king two squares', f.split(' ')[0].endswith('R4RK1') or 'RK1' in f.split('/')[7], f)
        await pg.wait_for_timeout(2600)
        await pg.evaluate("window.__simba.controller.testPosition('rnbqkbnr/ppp2ppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3','w')")
        await click_sq(pg, 'e5'); await click_sq(pg, 'd6'); await pg.wait_for_timeout(100)
        f = await fen(pg)
        check('En passant capture', f.split(' ')[0].startswith('rnbqkbnr/ppp2ppp/3P4/8/') or '/3P4/8/' in f, f)
        await pg.wait_for_timeout(2600)
        await pg.evaluate("window.__simba.controller.testPosition('8/P6k/8/8/8/8/6K1/8 w - - 0 1','w')")
        await click_sq(pg, 'a7'); await click_sq(pg, 'a8')
        check('Promotion asks which piece', await pg.is_visible('.promo'))
        await pg.click('.promo-choice[data-piece="wn"]'); await pg.wait_for_timeout(100)
        check('Chosen piece (knight) appears', (await fen(pg)).startswith('N7/'), await fen(pg))
        await pg.wait_for_timeout(2600)
        await pg.evaluate("window.__simba.controller.testPosition('7k/5Q2/6K1/8/8/8/8/8 w - - 0 1','w')")
        await click_sq(pg, 'f7'); await click_sq(pg, 'f8'); await pg.wait_for_timeout(1000)
        st = await pg.inner_text('.status')
        check('Checkmate is reported as a win', 'мат. вы победили' in st.lower(), st)
        await pg.evaluate("window.__simba.controller.testPosition('7k/8/5QK1/8/8/8/8/8 w - - 0 1','w')")
        await click_sq(pg, 'f6'); await click_sq(pg, 'f7'); await pg.wait_for_timeout(1000)
        st = await pg.inner_text('.status')
        check('Stalemate is reported as a draw', 'пат' in st.lower(), st)
        await pg.evaluate("window.__simba.controller.testPosition('6k1/8/6K1/8/8/8/8/1q6 w - - 0 1','w')")
        await click_sq(pg, 'g6'); await click_sq(pg, 'h6'); await pg.wait_for_timeout(3000)
        await pg.screenshot(path='shots/d-game.png')
        await pg.close()

        # ---------- a full game to mate through the board UI ----------
        pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        watch(pg)
        await pg.goto(BASE + '/ru-play-with-simba#play'); await pg.wait_for_timeout(300)
        await pg.click('label.choice:has(input[value=w])'); await pg.click('label.choice:has(input[value=novice])')
        await pg.click('text=Начать партию')
        # a helper engine (the same worker file) plays for the human, at the strongest level
        await pg.evaluate("""() => {
          const url = performance.getEntriesByType('resource').map(e => e.name).find(n => n.includes('bot.worker'));
          window.helper = new Worker(url, {type: 'module'});
          window.ask = fen => new Promise(r => { window.helper.onmessage = e => r(e.data.move); window.helper.postMessage({id: 1, fen, level: 'expert', history: window.__simba.controller.chess.history({verbose:true}).map(m=>m.before)}); });
        }""")
        plies = 0
        for _ in range(150):
            over = await pg.evaluate('!!window.__simba.controller.over')
            if over: break
            await pg.wait_for_function('window.__simba.controller.over || (window.__simba.controller.chess.turn()==="w" && !window.__simba.bot.busy && !document.querySelector("#simba-app").hasAttribute("data-thinking"))', timeout=15000)
            if await pg.evaluate('!!window.__simba.controller.over'): break
            await pg.wait_for_timeout(120)
            mv = await pg.evaluate('ask(window.__simba.controller.chess.fen())')
            n = await pg.evaluate('window.__simba.controller.chess.history().length')
            await click_sq(pg, mv[:2]); await click_sq(pg, mv[2:4])
            if len(mv) > 4: await pg.click(f'.promo-choice[data-piece="w{mv[4]}"]')
            await pg.wait_for_function(f'window.__simba.controller.chess.history().length > {n}', timeout=3000)
            plies += 1
        st = await pg.inner_text('.status')
        hist = await pg.evaluate('window.__simba.controller.chess.history()')
        check('Full game from move 1 to mate via the board', 'мат' in st.lower(), f'{len(hist)} plies; last moves: {" ".join(hist[-6:])}; status: {st}')
        await pg.screenshot(path='shots/d-mate.png')
        await pg.close()

        # ---------- Hebrew ----------
        pg = await b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        watch(pg)
        await pg.goto(BASE + '/he-play-with-simba#position-1'); await pg.wait_for_timeout(500)
        a1 = await pg.eval_on_selector('#board-host .square[data-square="a1"]', 'e => e.getBoundingClientRect().left')
        h1 = await pg.eval_on_selector('#board-host .square[data-square="h1"]', 'e => e.getBoundingClientRect().left')
        a8 = await pg.eval_on_selector('#board-host .square[data-square="a8"]', 'e => e.getBoundingClientRect().top')
        dirv = await pg.evaluate('document.documentElement.dir')
        check('Hebrew page is RTL, board keeps a1 bottom-left', dirv == 'rtl' and a1 < h1 and a8 < await pg.eval_on_selector('#board-host .square[data-square="a1"]', 'e => e.getBoundingClientRect().top'))
        q = await pg.inner_text('.question')
        check('Hebrew question text', 'סאראנה' in q, q)
        await pg.screenshot(path='shots/m-he-puzzle.png')
        await click_sq(pg, 'c5'); await click_sq(pg, 'b5'); await pg.wait_for_timeout(900)
        check('Hebrew wrong-move message', 'סאראנה שיחק מסע אחר' in await pg.inner_text('.feedback'))
        await pg.goto(BASE + '/he-play-with-simba'); await pg.wait_for_timeout(400)
        await pg.screenshot(path='shots/m-he-home.png')
        await pg.close()

        # ---------- carousel: buttons, keyboard, swipe ----------
        pg = await b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
        watch(pg)
        await pg.goto(BASE + '/ru-play-with-simba'); await pg.wait_for_timeout(300)
        await pg.click('[data-story=next]'); await pg.wait_for_timeout(700)
        c = await pg.inner_text('.story-count')
        check('Carousel next button', c.startswith('История 2'), c)
        await pg.focus('.story-track'); await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(700)
        c = await pg.inner_text('.story-count')
        check('Carousel keyboard arrow', c.startswith('История 3'), c)
        # swipe: scroll the track as a finger would
        await pg.evaluate("document.querySelector('.story-track').scrollBy({left: 330, behavior: 'instant'})"); await pg.wait_for_timeout(500)
        c = await pg.inner_text('.story-count')
        check('Carousel follows a swipe', c.startswith('История 4'), c)
        # back to the first card at once (a smooth scroll stalls on a machine without a graphics card)
        await pg.evaluate("(() => { const t = document.querySelector('.story-track'); t.style.scrollBehavior = 'auto'; document.documentElement.style.scrollBehavior = 'auto'; t.scrollLeft = 0; document.querySelector('#story-sarana').scrollIntoView({block: 'center', inline: 'start'}); })()")
        # wait until neither the track nor the page is still scrolling
        await pg.wait_for_function("() => { const t = document.querySelector('.story-track'), k = t.scrollLeft + ':' + scrollY; const same = window.__lastScroll === k; window.__lastScroll = k; return same; }", timeout=8000)
        await pg.click('#story-sarana button')
        # the screen change runs inside a view transition: polled, so a slow machine is given the time it needs
        try: await pg.wait_for_function("() => location.hash === '#position-1'", timeout=6000)
        except Exception: pass
        hs = await pg.evaluate("location.hash + ' mode=' + document.getElementById('simba-app').dataset.mode")
        check('Card action opens the position', hs.startswith('#position-1 '), hs)
        imgs = await pg.evaluate("[...document.querySelectorAll('.story img')].map(i=>i.loading)")
        check('Carousel photos load lazily', all(x == 'lazy' for x in imgs), imgs)
        await pg.goto(BASE + '/ru-play-with-simba'); await pg.wait_for_timeout(200)
        await pg.evaluate("document.querySelector('#stories').scrollIntoView()"); await pg.wait_for_timeout(500)
        await pg.screenshot(path='shots/m-stories.png')
        await pg.close()

        # ---------- remarks can be switched off ----------
        pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        watch(pg)
        await pg.goto(BASE + '/ru-play-with-simba#position-1'); await pg.wait_for_timeout(300)
        await pg.click('#voice-toggle')
        await click_sq(pg, 'c3'); await click_sq(pg, 'b5'); await pg.wait_for_timeout(900)
        check('Remarks switched off stay silent', await pg.is_hidden('.simba-bubble'))
        await pg.reload(); await pg.wait_for_timeout(300)
        check('Remarks setting remembered', await pg.get_attribute('#voice-toggle', 'aria-pressed') == 'false')
        await pg.click('#voice-toggle')
        await pg.close()

        check('No script errors on any page', not errors, errors[:5])
        await b.close()
    print('\nSUMMARY', sum(r[1] for r in results), '/', len(results))
    json.dump(results, open('test/results.json', 'w'), ensure_ascii=False, indent=1)
    return all(r[1] for r in results)

import sys
sys.exit(0 if asyncio.run(main()) else 1)
