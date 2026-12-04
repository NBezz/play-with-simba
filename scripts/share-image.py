# Builds the link-preview pictures (1200x630) for the four editions: art/share-<lang>.jpg → src/art/
import asyncio, base64, pathlib, sys
from playwright.async_api import async_playwright
R = pathlib.Path(__file__).resolve().parent.parent
b64 = lambda p: base64.b64encode((R / p).read_bytes()).decode()
font = lambda fam, f: f"@font-face{{font-family:'{fam}';src:url(data:font/woff2;base64,{b64('node_modules/@fontsource/' + f)}) format('woff2')}}"
T = {
 'en': ('Play with Simba', 'Chess room of the Tsameret-Duna club · Ashdod', 'Five levels · grandmaster moves · four languages'),
 'ru': ('Играй с Симбой', 'Шахматная комната клуба «Цамерет-Дюна» · Ашдод', 'Пять уровней · ходы гроссмейстеров · четыре языка'),
 'he': ('משחקים עם סימבה', 'חדר השחמט של מועדון צמרת־דיונה · אשדוד', 'חמש רמות · מהלכי רבי־אמנים · ארבע שפות'),
 'fr': ('Joue avec Simba', 'La salle d’échecs du club Tsameret-Duna · Ashdod', 'Cinq niveaux · coups de grands maîtres · quatre langues'),
}
def page(lang):
    title, sub, line = T[lang]; rtl = lang == 'he'
    fam = "'Secular One'" if rtl else "'Oswald'"
    return f"""<!doctype html><html dir="{'rtl' if rtl else 'ltr'}"><meta charset="utf-8"><style>
{font('Oswald','oswald/files/oswald-latin-700-normal.woff2')}{font('Oswald','oswald/files/oswald-cyrillic-700-normal.woff2')}{font('Secular One','secular-one/files/secular-one-hebrew-400-normal.woff2')}{font('Secular One','secular-one/files/secular-one-latin-400-normal.woff2')}
*{{margin:0;box-sizing:border-box}}body{{width:1200px;height:630px;overflow:hidden;position:relative;font-family:{fam},sans-serif;color:#fff;background:#140b2e}}
.bg{{position:absolute;inset:0;background:url(data:image/png;base64,{b64('art/ashdod-sunset-full.png')}) center/cover}}
.shade{{position:absolute;inset:0;background:linear-gradient({'270deg' if rtl else '90deg'},rgba(20,11,46,.94) 0%,rgba(20,11,46,.82) 46%,rgba(20,11,46,.12) 78%)}}
.cat{{position:absolute;bottom:-6px;{'left' if rtl else 'right'}:56px;height:560px;filter:drop-shadow(0 18px 30px rgba(0,0,0,.55));{'transform:scaleX(-1);' if rtl else ''}}}
.txt{{position:absolute;top:0;bottom:0;{'right' if rtl else 'left'}:64px;width:690px;display:flex;flex-direction:column;justify-content:center;gap:22px}}
.k{{font-size:26px;letter-spacing:{'0' if rtl else '.06em'};color:#ffd166;text-transform:uppercase}}
h1{{font-size:{'92px' if lang in ('en','fr') else '86px'};line-height:1.02;text-shadow:0 6px 0 #ff4f9a,0 14px 30px rgba(0,0,0,.5)}}
.s{{font-size:31px;line-height:1.25;font-weight:400;font-family:{fam},sans-serif;opacity:.96}}
.l{{font-size:23px;color:#9ff6ff}}
</style><div class="bg"></div><div class="shade"></div><img class="cat" src="data:image/png;base64,{b64('art/simba-hello-full.png')}">
<div class="txt"><div class="k">tsamerethashivyon.com</div><h1>{title}</h1><div class="s">{sub}</div><div class="l">{line}</div></div></html>"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width': 1200, 'height': 630})
        for lang in T:
            await pg.set_content(page(lang)); await pg.wait_for_timeout(400)
            await pg.screenshot(path=str(R / f'src/art/share-{lang}.jpg'), type='jpeg', quality=86)
        await b.close()
asyncio.run(main())
