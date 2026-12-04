import asyncio, gzip
from playwright.async_api import async_playwright
def size(body, url):
    text = any(url.split('?')[0].endswith(x) for x in ('.js','.css','.html','')) or '/ru-' in url
    return len(gzip.compress(body, 9)) if text and not url.endswith(('.webp','.woff2','.png','.ico')) else len(body)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for label, url, w, h in [('Phone 390, open first position', '/ru-play-with-simba#position-1', 390, 844), ('Desktop 1440, open first position', '/ru-play-with-simba#position-1', 1440, 900), ('Phone 390, home screen', '/ru-play-with-simba', 390, 844)]:
            pg = await b.new_page(viewport={'width': w, 'height': h})
            got = []
            async def on(r):
                try: got.append((r.url, size(await r.body(), r.url)))
                except Exception: pass
            pg.on('response', lambda r: asyncio.ensure_future(on(r)))
            await pg.goto('http://localhost:4173' + url, wait_until='networkidle'); await pg.wait_for_timeout(800)
            first = list(got)
            print(f'\n== {label}: {sum(s for _, s in first)/1024:.1f} KB in {len(first)} files')
            for u, s in first: print(f'   {s/1024:6.1f} KB  {u.replace("http://localhost:4173","")}')
            if 'position' in url and w == 390:
                n = len(got)
                await pg.click('[data-mode-tab=play]'); await pg.wait_for_timeout(1500)
                await pg.click('text=Начать партию'); await pg.wait_for_timeout(300)
                await pg.click('#board-host .square[data-square="e2"]'); await pg.click('#board-host .square[data-square="e4"]'); await pg.wait_for_timeout(2000)
                extra = got[n:]
                print(f'== Choosing "play Simba" adds {sum(s for _, s in extra)/1024:.1f} KB in {len(extra)} files')
                for u, s in extra: print(f'   {s/1024:6.1f} KB  {u.replace("http://localhost:4173","")}')
            await pg.close()
        await b.close()
asyncio.run(main())
