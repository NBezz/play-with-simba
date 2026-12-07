// Простой статический сервер для проверок: node tools/serve.js 8765 out
const http = require('http'), fs = require('fs'), path = require('path');
const port = +process.argv[2] || 8765, root = path.resolve(__dirname, '..', process.argv[3] || 'out');
const T = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.mp3': 'audio/mpeg', '.js': 'text/javascript', '.png': 'image/png' };
http.createServer((q, r) => {
  const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!p.startsWith(root)) { r.writeHead(403); return r.end(); }
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
}).listen(port, '127.0.0.1', () => console.log('serve', root, 'on', port));
