// Local preview: serves the built game first, then files from a copy of the live site.
import http from 'node:http';
import {readFile, stat} from 'node:fs/promises';
import {join, extname} from 'node:path';
const roots = process.argv.slice(3);
const port = +process.argv[2] || 4173;
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.woff2':'font/woff2','.png':'image/png','.ico':'image/x-icon','.json':'application/json','.svg':'image/svg+xml','.wasm':process.env.BADWASM ? 'application/octet-stream' : 'application/wasm','.mp3':'audio/mpeg','.txt':'text/plain; charset=utf-8'};
http.createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  for (const root of roots) for (const cand of [path, path + '.html', path.endsWith('/') ? path + 'index.html' : null]) {
    if (!cand) continue;
    const file = join(root, cand);
    try { if ((await stat(file)).isFile()) { res.writeHead(200, {'content-type': types[extname(file)] || 'application/octet-stream'}); return res.end(await readFile(file)); } } catch {}
  }
  res.writeHead(404); res.end('not found');
}).listen(port, () => console.log('http://localhost:' + port + '/ru-play-with-simba'));
