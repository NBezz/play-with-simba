# Frame rate while pieces move (knight jump, capture) on a phone-sized and a desktop screen, 3D view.
import asyncio, json
from playwright.async_api import async_playwright
JS = """() => new Promise(done => { const t = []; let last = performance.now(); const end = last + 1400;
  const f = now => { t.push(now - last); last = now; if (now < end) requestAnimationFrame(f); else done(t); }; requestAnimationFrame(f); })"""
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w, h, cpu in [(1440, 900, 1), (390, 844, 4)]:
      pg = await b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=2 if w < 500 else 1)
      cdp = await pg.context.new_cdp_session(pg)
      await cdp.send('Emulation.setCPUThrottlingRate', {'rate': cpu})
      await pg.goto('http://localhost:4173/ru-play-with-simba#position-1'); await pg.wait_for_timeout(1500)
      rec = asyncio.ensure_future(pg.evaluate(JS))
      await pg.wait_for_timeout(100)
      await pg.click('#board-host .square[data-square="c3"]'); await pg.click('#board-host .square[data-square="b5"]')
      t = await rec
      fps = 1000 / (sum(t) / len(t)); worst = max(t)
      print(json.dumps({'screen': f'{w}x{h}', 'cpu_slowdown': cpu, 'avg_fps': round(fps, 1), 'longest_frame_ms': round(worst, 1), 'frames_over_33ms': sum(x > 33 for x in t)}))
      await pg.close()
    await b.close()
asyncio.run(main())
