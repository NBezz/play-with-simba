'use strict';
const {spawnSync} = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');

function probe(platform, run) {
  if (platform !== 'darwin') return '';
  try {
    const r = run('/usr/bin/python3', ['-I', '-S', '-B', path.join(__dirname, 'browser_preflight.py')],
                  {timeout: 5000, encoding: 'utf8', stdio: ['ignore','ignore','pipe']});
    if (r.status === 0 && !r.error && !r.signal) return '';
    if (r.status === 77 && r.stderr?.trim()) return r.stderr.trim();
  } catch {}
  return 'SKIP 77: browser NOT RUN. Cannot verify macOS GUI access.';
}

function requireGUI() {
  const stop = probe(process.platform, spawnSync);
  if (stop) {
    fs.writeSync(2, stop + '\n');
    process.exit(77);
  }
}
module.exports = {probe, requireGUI};
