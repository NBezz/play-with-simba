# v134–138: layered Simba, castling vault, en passant, transitions, tension glow, film
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        errs=[]; pg.on('response', lambda r: r.status == 404 and print('404', r.url)); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type=='error' and errs.append(m.text))
        await pg.goto('http://localhost:4173/ru-play-with-simba'); await pg.wait_for_timeout(400)
        await pg.evaluate("localStorage.removeItem('simba-look')")
        await pg.evaluate("location.hash = '#play'"); await pg.wait_for_timeout(1000)
        print('mode after transition:', await pg.evaluate("document.querySelector('#simba-app').dataset.mode"))
        await pg.click('label.choice:has(input[value=w])'); await pg.click('label.choice:has(input[value=novice])'); await pg.click('button.primary.big'); await pg.wait_for_timeout(1300)
        print('layers:', await pg.evaluate("document.querySelectorAll('.cat-pop.hello img').length"))
        await pg.screenshot(path='shots/v134-hello-layers.png', clip={'x': 60, 'y': 420, 'width': 420, 'height': 420})
        await pg.wait_for_timeout(2600)
        S = "window.__simba"
        # castling
        await pg.evaluate(f"{S}.controller.testPosition('r3k2r/pppq1ppp/2n2n2/3pp3/3PP3/2N2N2/PPPQ1PPP/R3K2R w KQkq - 0 1', 'w')"); await pg.wait_for_timeout(500)
        await pg.click('#board-host .square[data-square="e1"]'); await pg.click('#board-host .square[data-square="g1"]'); await pg.wait_for_timeout(330)
        await pg.screenshot(path='shots/v135-castle-vault.png', clip={'x': 120, 'y': 190, 'width': 560, 'height': 570})
        await pg.wait_for_timeout(450); print('fort:', await pg.evaluate("document.querySelectorAll('.fort').length"))
        await pg.screenshot(path='shots/v135-castle-fort.png', clip={'x': 120, 'y': 190, 'width': 560, 'height': 570})
        await pg.wait_for_timeout(2500)
        # en passant
        await pg.evaluate(f"{S}.controller.testPosition('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2', 'w')"); await pg.wait_for_timeout(500)
        await pg.click('#board-host .square[data-square="e5"]'); await pg.click('#board-host .square[data-square="d6"]'); await pg.wait_for_timeout(260)
        print('zap/ep:', await pg.evaluate("[document.querySelectorAll('.zap').length, document.querySelectorAll('.ep-tag').length]"))
        await pg.screenshot(path='shots/v135-en-passant.png', clip={'x': 120, 'y': 190, 'width': 560, 'height': 570})
        await pg.wait_for_timeout(2500)
        # tension
        for name, sc in [('danger', -700), ('glory', 650)]:
            await pg.evaluate(f"{S}.controller.showEval({sc})"); await pg.wait_for_timeout(1100)
            print('tension:', await pg.evaluate("document.querySelector('#board-host').dataset.tension"))
            await pg.screenshot(path=f'shots/v137-{name}.png', clip={'x': 100, 'y': 120, 'width': 600, 'height': 680})
        # film: a short game with a blunder, then the review
        await pg.evaluate(f"{S}.controller.testPosition('rnbqkbnr/pppp1ppp/8/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 0 1', 'w')"); await pg.wait_for_timeout(500)
        await pg.evaluate(f"(() => {{ const c = {S}.controller; c.chess.load('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'); for (const m of ['e4','e5','Bc4','Nc6','Qh5','Nf6','Qxf7#']) c.chess.move(m); {S}.openReview(c); }})()")
        await pg.wait_for_timeout(2500)
        print('film button:', await pg.evaluate("!!document.querySelector('.review-film')"))
        await pg.click('.review-film'); await pg.wait_for_timeout(1200)
        await pg.screenshot(path='shots/v138-film-title.png')
        await pg.wait_for_timeout(6100)
        await pg.screenshot(path='shots/v138-film-zoom.png')
        print('zoom:', await pg.evaluate("document.querySelector('#board-host').classList.contains('film-zoom')"), 'caption:', await pg.evaluate("document.querySelector('.film-cap')?.textContent"))
        await pg.wait_for_timeout(5000)
        print('film ended:', await pg.evaluate("!document.querySelector('.film')"))
        print('errors:', errs)
        await b.close()
asyncio.run(main())
