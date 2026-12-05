# Which browser the browser checks run in: BROWSER=chromium (default) or BROWSER=webkit (Safari's engine).
import os
NAME = os.environ.get('BROWSER', 'chromium')
PDF = NAME == 'chromium'          # printing to PDF exists only in Chromium

async def launch(p, system_chrome=False):
    if NAME == 'webkit':
        return await p.webkit.launch()
    if system_chrome and os.path.exists('/usr/bin/google-chrome'):
        return await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    return await p.chromium.launch()
