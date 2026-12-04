#!/bin/sh
# Self-contained preview bundle for the artifact viewer: relative paths, fonts inlined, site-only script removed.
set -e
cd "$(dirname "$0")/.."
rm -rf /tmp/pv && npx vite build --base ./ --outDir /tmp/pv --emptyOutDir >/dev/null
python3 - <<'PY'
import re,base64,os
d='/tmp/pv/play-with-simba/'
css=open(d+'app.css').read()
def rep(m):
    p=d+os.path.basename(m.group(1).split('?')[0])
    if os.path.exists(p) and p.endswith('.woff2'): return 'url(data:font/woff2;base64,'+base64.b64encode(open(p,'rb').read()).decode()+')'
    return m.group(0)
css=re.sub(r'url\((?:")?(\.?/?[^)"]+\.woff2)(?:")?\)',rep,css); open(d+'app.css','w').write(css)
for f in os.listdir(d):
    if f.endswith('.woff2'): os.remove(d+f)
js=open(d+'app.js').read().replace('"/assets/','"./assets/').replace("'/assets/","'./assets/").replace('`/assets/','`./assets/'); open(d+'app.js','w').write(js)
for f in os.listdir('/tmp/pv'):
    if f.endswith('.html'):
        s=open('/tmp/pv/'+f).read()
        s=re.sub(r'href="/((?:ru-|he-|fr-)?)play-with-simba"',r'href="\1play-with-simba.html"',s)
        s=re.sub(r'<script[^>]*src="/giving.js[^"]*"[^>]*></script>','',s)
        open('/tmp/pv/'+f,'w').write(s)
PY
mkdir -p /tmp/pv/play-with-simba/stockfish && cp vendor/stockfish/* /tmp/pv/play-with-simba/stockfish/
cp /tmp/pv/ru-play-with-simba.html /tmp/pv/index.html
mkdir -p /tmp/pv/assets && cp -r /tmp/pv_assets_keep/jerusalem-masters-final-2026 /tmp/pv/assets/
rm -rf /home/claude/pv && cp -r /tmp/pv /home/claude/pv
find /home/claude/pv -type f | sed 's|/home/claude/pv/||' | sort | python3 -c "import sys,json;print(json.dumps([{'as':l.strip(),'path':'/home/claude/pv/'+l.strip()} for l in sys.stdin]))"
